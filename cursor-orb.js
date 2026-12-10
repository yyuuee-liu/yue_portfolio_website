(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarsePointer = window.matchMedia("(pointer: coarse)");
  if (coarsePointer.matches) return;

  /* 统一冷色调光环与像素星屑（冰青 → 极光钴蓝 → 深电靛紫 + 柔石板蓝灰） */
  const COOL_RING_STOPS = [
    [86, 236, 255],  // 冰川冷青
    [78, 132, 255],  // 极光钴蓝
    [134, 86, 255],  // 深电靛紫
    [78, 76, 138],   // 雾靛消散
  ];
  /* 差值/反向（difference）模式下的外环光谱：趋近 0 即彻底融入底图零灰雾，在暗色块上激发电青/钴蓝/紫罗兰高亮反向，亮色块上形成锐利冷暖对比棱边 */
  const DIFF_RING_STOPS = [
    [255, 255, 255], // 纯白核心内环：100% 黑白精确反转
    [136, 228, 255], // 高饱和冰青差值棱边
    [96, 134, 255],  // 钴蓝差值光环
    [152, 88, 245],  // 电紫差值外缘
    [0, 0, 0],       // 纯黑 = difference 恒等元（外缘无任何灰雾残留）
  ];
  const COOL_ORB_PIXELS = [
    "#64ecff", // 冰青
    "#6b9bff", // 钴蓝
    "#a478ff", // 丁香电紫
    "#e4ecff", // 冷白
    "#3b4668", // 柔靛灰蓝点
  ];
  const DIFF_ORB_PIXELS = [
    "#ffffff",
    "#8ae8ff",
    "#789eff",
    "#be82ff",
    "#ffffff",
  ];
  const INTERACTIVE_SELECTOR = [
    "a",
    "button",
    "[role='button']",
    "summary",
    "input",
    "textarea",
    "select",
    ".project-live",
    ".project-visual",
    ".gallery-card",
    ".media-frame img",
    ".record-card-thumb img",
    ".archive-visual-media img",
    "video",
    ".lab-index a",
    ".agent-fab",
    ".case-story-link",
    ".text-action",
  ].join(", ");

  function sampleLinearStops(stops, t) {
    const clamped = Math.max(0, Math.min(1, t));
    const scaled = clamped * (stops.length - 1);
    const idx = Math.min(stops.length - 2, Math.floor(scaled));
    const frac = scaled - idx;
    const a = stops[idx];
    const b = stops[idx + 1];
    return [
      a[0] + (b[0] - a[0]) * frac,
      a[1] + (b[1] - a[1]) * frac,
      a[2] + (b[2] - a[2]) * frac,
    ];
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /* 单画布统一层：由父容器 .archive-cursor-layer 自身直接切换 normal / difference，避免 fixed + z-index 隔离导致混合失效 */
  let layer = document.querySelector(".archive-cursor-layer");
  let canvas = document.querySelector("#pixel-trail");
  if (!layer || !canvas) {
    layer = document.createElement("div");
    layer.className = "archive-cursor-layer";
    layer.setAttribute("aria-hidden", "true");
    canvas = document.createElement("canvas");
    canvas.id = "pixel-trail";
    layer.appendChild(canvas);
    document.body.appendChild(layer);
  }
  const staleCore = document.querySelector("#pixel-trail-core");
  if (staleCore) staleCore.remove();

  const ctx = canvas.getContext("2d");
  const TRAIL_STEP = 8;
  const ORB_BUF = 84;
  const orbBufCanvas = document.createElement("canvas");
  orbBufCanvas.width = ORB_BUF;
  orbBufCanvas.height = ORB_BUF;
  const orbBufCtx = orbBufCanvas.getContext("2d", { alpha: true });
  const orbBufImg = orbBufCtx.createImageData(ORB_BUF, ORB_BUF);
  const orbBufData = orbBufImg.data;

  let width = 1;
  let height = 1;
  let dpr = 1;
  let frame = 0;
  let visible = !document.hidden;
  let active = false;
  let blocked = false;
  let modeDisabled = false;
  let hoverInteractive = false;
  let hoverSoft = false;
  let lastFrame = 0;
  let velocity = 0;
  let lastMove = 0;
  let idleSince = 0;
  let rippleTime = -10000;
  let orbExpand = 0;       // 0 = 常规精巧小光球（海浪外全站保持小巧）；1 = 仅在首页海浪区间放大为完整光球
  let orbTargetExpand = 0;
  let interactiveGlow = 0; // 悬停可交互信息时的微弱色彩凝练反馈（不改变小尺寸）
  let layerAlphaSmooth = 1;
  let currentBlendMode = "";
  let pointer = { x: 0, y: 0 };
  let center = { x: 0, y: 0 };
  let heroWaveEvaluator = null;

  function syncBlendMode(useOpticalMix) {
    const nextMode = useOpticalMix ? "difference" : "normal";
    if (nextMode !== currentBlendMode) {
      currentBlendMode = nextMode;
      layer.style.mixBlendMode = nextMode;
    }
  }

  function resize() {
    const bounds = layer.getBoundingClientRect();
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(performance.now());
  }

  function clear() {
    active = false;
    cancelAnimationFrame(frame);
    frame = 0;
    ctx.clearRect(0, 0, width, height);
  }

  function evaluateState(timestamp) {
    let waveProximity = 0;
    if (heroWaveEvaluator) {
      const waveInfo = heroWaveEvaluator(center.x, center.y, true);
      if (waveInfo && typeof waveInfo.proximity === "number") {
        waveProximity = clamp(waveInfo.proximity, 0, 1);
      }
    }
    // 除了首页海浪区放大为 1.0x，其余全站保持小巧尺寸；仅在非海浪区的可交互高亮位置（图片、按钮、卡片等）由外层容器切换为 difference 差值反向混合
    const onWave = waveProximity > 0.05;
    const useOpticalMix = !onWave && hoverInteractive;
    orbTargetExpand = waveProximity;
    syncBlendMode(useOpticalMix);

    const targetAlpha = 1;
    const targetInteractive = hoverInteractive ? 1 : 0;
    const delta = Math.min(40, Math.max(8, timestamp - lastFrame || 16.7));
    const expandMix = 1 - Math.exp(-delta * 0.013);
    orbExpand += (orbTargetExpand - orbExpand) * expandMix;
    interactiveGlow += (targetInteractive - interactiveGlow) * expandMix;
    layerAlphaSmooth += (targetAlpha - layerAlphaSmooth) * expandMix;
  }

  function draw(timestamp) {
    ctx.clearRect(0, 0, width, height);
    if (!active || blocked || modeDisabled) return;

    evaluateState(timestamp);

    const idle = clamp(1 - velocity / 1.4, 0, 1);
    const slow = clamp(1 - velocity / 4, 0, 1);
    const age = Math.max(0, timestamp - idleSince);
    const t = reducedMotion.matches ? 0 : timestamp * 0.001 * 1.05;
    const cx = center.x;
    const cy = center.y;
    const isOpticalMix = currentBlendMode !== "normal";

    // 海浪处（orbExpand=1）为 1.0 倍完整球；海浪以外全站各处保持 0.44 倍小巧状态
    const fullBase = Math.max(58, Math.min(width, height) * 0.105);
    const restBase = Math.max(25, fullBase * 0.44);
    const orbBase = restBase + (fullBase - restBase) * orbExpand;
    const orbMaxRadius = orbBase * 2.85;
    const coreOpacity = 0.72 + 0.08 * orbExpand;
    const haloScale = Math.min(1, 0.82 + 0.18 * orbExpand + 0.14 * interactiveGlow * (1 - orbExpand));
    const layerAlpha = layerAlphaSmooth;
    const morphAmp = 0.56 + 0.24 * orbExpand;

    const wavePatchInfo = heroWaveEvaluator ? heroWaveEvaluator(cx, cy, false, orbMaxRadius) : null;
    const evalDarkness = wavePatchInfo && typeof wavePatchInfo.evalDarkness === "function"
      ? wavePatchInfo.evalDarkness
      : null;

    /* 第 1 层：受控低频有机轮廓（在圆润饱满基础上温和拉长与舒展，去掉尖锐多角突起）+ 光环与核心 */
    let ptr = 0;
    for (let py = 0; py < ORB_BUF; py += 1) {
      const dy = ((py / (ORB_BUF - 1)) - 0.5) * 2 * orbMaxRadius;
      const scrY = cy + dy;
      for (let px = 0; px < ORB_BUF; px += 1) {
        const dx = ((px / (ORB_BUF - 1)) - 0.5) * 2 * orbMaxRadius;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const haloWobble = 1
          + morphAmp * (
            0.072 * Math.sin(angle * 2 + t * 1.7 + Math.cos(t * 0.8) * 0.5)
            + 0.036 * Math.cos(angle - t * 1.35)
            + 0.018 * Math.sin(angle * 3 + t * 2.1)
          )
          + idle * 0.018 * Math.sin(angle * 2 + t * 2.4);
        const coreWobble = 1
          + morphAmp * (
            0.062 * Math.sin(angle * 2 - t * 1.45 + 0.9)
            + 0.030 * Math.cos(angle + t * 1.15)
          );
        const uOrb = dist / (orbBase * Math.max(0.76, haloWobble));
        const uCore = dist / (orbBase * Math.max(0.76, coreWobble));

        if (uOrb >= 2.2) {
          orbBufData[ptr] = 0;
          orbBufData[ptr + 1] = 0;
          orbBufData[ptr + 2] = 0;
          orbBufData[ptr + 3] = 0;
        } else {
          const coreMix = (1 - smoothstep(0.26, 0.72, uCore)) * coreOpacity;
          const ringBell = Math.exp(-((uOrb - 0.86) ** 2) / 0.24);
          const outerFade = (1 - smoothstep(1.0, 2.2, uOrb)) * 0.42;
          const haloMix = Math.min(0.88, (ringBell * 0.84 + outerFade * 0.45) * haloScale);
          const ringT = clamp((uOrb - 0.55) / 1.35, 0, 1);

          if (!isOpticalMix) {
            const effAlpha = 1 - (1 - haloMix) * (1 - coreMix);
            if (effAlpha <= 0.004) {
              orbBufData[ptr] = 0;
              orbBufData[ptr + 1] = 0;
              orbBufData[ptr + 2] = 0;
              orbBufData[ptr + 3] = 0;
            } else {
              const isDarkArea = evalDarkness ? evalDarkness(cx + dx, scrY) : 0;
              const coreR = 44 + (244 - 44) * isDarkArea;
              const coreG = 52 + (247 - 52) * isDarkArea;
              const coreB = 78 + (255 - 78) * isDarkArea;
              const [cr, cg, cb] = sampleLinearStops(COOL_RING_STOPS, ringT);
              const invCore = 1 - coreMix;
              const r = (cr * haloMix * invCore + coreR * coreMix) / effAlpha;
              const g = (cg * haloMix * invCore + coreG * coreMix) / effAlpha;
              const b = (cb * haloMix * invCore + coreB * coreMix) / effAlpha;
              orbBufData[ptr] = r > 255 ? 255 : r < 0 ? 0 : r;
              orbBufData[ptr + 1] = g > 255 ? 255 : g < 0 ? 0 : g;
              orbBufData[ptr + 2] = b > 255 ? 255 : b < 0 ? 0 : b;
              orbBufData[ptr + 3] = Math.round(Math.min(1, effAlpha * 1.04) * layerAlpha * 255);
            }
          } else {
            // 真 difference 差值反向单层混合：中心 100% 纯白（黑变白/白变黑），外环平滑过渡至冷色差值光谱并归零
            const crispCore = 1 - smoothstep(0.40, 0.62, uCore);
            const diffT = clamp((uOrb - 0.42) / 1.28, 0, 1);
            const haloFalloff = 1 - smoothstep(0.55, 1.75, uOrb);
            const ringAlpha = haloFalloff * (1 - crispCore) * 0.90;
            const totalAlpha = Math.max(crispCore, ringAlpha);
            if (totalAlpha <= 0.008) {
              orbBufData[ptr] = 0;
              orbBufData[ptr + 1] = 0;
              orbBufData[ptr + 2] = 0;
              orbBufData[ptr + 3] = 0;
            } else {
              const [dr, dg, db] = sampleLinearStops(DIFF_RING_STOPS, diffT);
              const r = dr + (255 - dr) * crispCore;
              const g = dg + (255 - dg) * crispCore;
              const b = db + (255 - db) * crispCore;
              orbBufData[ptr] = r > 255 ? 255 : r < 0 ? 0 : r;
              orbBufData[ptr + 1] = g > 255 ? 255 : g < 0 ? 0 : g;
              orbBufData[ptr + 2] = b > 255 ? 255 : b < 0 ? 0 : b;
              orbBufData[ptr + 3] = Math.round(Math.min(1, totalAlpha) * 255);
            }
          }
        }
        ptr += 4;
      }
    }

    orbBufCtx.putImageData(orbBufImg, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      orbBufCanvas,
      cx - orbMaxRadius,
      cy - orbMaxRadius,
      orbMaxRadius * 2,
      orbMaxRadius * 2,
    );

    /* 第 2 层：空间网格闪烁像素星屑（常态紧凑收敛，放大态丰富璀璨） */
    const step = orbExpand > 0.35 ? TRAIL_STEP : 6;
    const halfCell = step * 0.5;
    const minCol = Math.max(0, Math.floor((cx - orbMaxRadius) / step));
    const maxCol = Math.min(Math.ceil(width / step), Math.ceil((cx + orbMaxRadius) / step));
    const minRow = Math.max(0, Math.floor((cy - orbMaxRadius) / step));
    const maxRow = Math.min(Math.ceil(height / step), Math.ceil((cy + orbMaxRadius) / step));
    const dustCutoff = 0.946 - 0.036 * orbExpand;
    const dustSpread = 0.24 + 0.12 * orbExpand;

    for (let row = minRow; row <= maxRow; row += 1) {
      const y = row * step;
      for (let col = minCol; col <= maxCol; col += 1) {
        const x = col * step;
        const distNorm = Math.hypot(x + halfCell - cx, y + halfCell - cy) / orbBase;
        if (distNorm <= 0.52 || distNorm >= 1.82) continue;

        const ringFalloff = 1 - Math.abs(distNorm - 1.0) / 0.81;
        if (ringFalloff <= 0) continue;

        const randomBase = Math.sin(col * 127.1 + row * 311.7) * 43758.5453;
        const random = randomBase - Math.floor(randomBase);
        if (random <= dustCutoff - ringFalloff * dustSpread) continue;

        const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + col * 0.45 - row * 0.33 + random * 6.28);
        const dustPalette = isOpticalMix ? DIFF_ORB_PIXELS : COOL_ORB_PIXELS;
        const pIdx = Math.floor(((distNorm * 0.68 + t * 0.4 + random) % 1 + 1) % 1 * dustPalette.length);
        const sizeBase = pulse > 0.68 ? 3.1 : 2.0;
        const size = sizeBase * (0.76 + 0.24 * orbExpand);
        ctx.globalAlpha = Math.min(0.9, ringFalloff * (0.64 + 0.2 * orbExpand)) * layerAlpha;
        ctx.fillStyle = dustPalette[pIdx];
        ctx.fillRect(
          x + (step - size) * 0.5,
          y + (step - size) * 0.5,
          size,
          size,
        );
      }
    }

    /* 鼠标静止时追加轻柔像素涟漪（放大态更舒展，常规态细腻轻点） */
    if (!reducedMotion.matches && age > 700 && timestamp - rippleTime > 2400) {
      rippleTime = timestamp;
    }
    const rippleAge = timestamp - rippleTime;
    if (!reducedMotion.matches && rippleAge >= 0 && rippleAge < 900 && idle > 0.45 && slow > 0.4) {
      const rippleRadius = orbBase * 0.72 + rippleAge * (0.048 + 0.036 * orbExpand);
      const rippleAlpha = (1 - rippleAge / 900) * (0.34 + 0.14 * orbExpand) * idle * layerAlpha;
      let stepIdx = 0;
      for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 12) {
        const rx = Math.round((cx + Math.cos(angle) * rippleRadius) / step) * step;
        const ry = Math.round((cy + Math.sin(angle) * rippleRadius) / step) * step;
        ctx.globalAlpha = rippleAlpha;
        ctx.fillStyle = COOL_ORB_PIXELS[stepIdx % 3];
        ctx.fillRect(rx + halfCell - 1.5, ry + halfCell - 1.5, 2.5, 2.5);
        stepIdx += 1;
      }
    }
    ctx.globalAlpha = 1;
  }

  function animate(timestamp) {
    frame = 0;
    if (!visible || !active || blocked || modeDisabled || reducedMotion.matches) return;
    const delta = Math.min(40, Math.max(8, timestamp - lastFrame || 16.7));
    lastFrame = timestamp;
    const mix = 1 - Math.exp(-delta * 0.02);
    center.x += (pointer.x - center.x) * mix;
    center.y += (pointer.y - center.y) * mix;
    velocity *= Math.exp(-delta * 0.009);
    if (timestamp - lastMove > 150) velocity *= 0.92;
    draw(timestamp);
    frame = requestAnimationFrame(animate);
  }

  function start() {
    if (visible && active && !blocked && !modeDisabled && !reducedMotion.matches && !frame) {
      lastFrame = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }

  window.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    if (modeDisabled) {
      blocked = true;
      clear();
      return;
    }

    const targetEl = event.target instanceof Element ? event.target : null;
    const inModal = Boolean(targetEl?.closest(".agent-panel, .lightbox-backdrop.is-open"));
    blocked = inModal;
    if (blocked) {
      clear();
      return;
    }

    const interactiveEl = targetEl?.closest(INTERACTIVE_SELECTOR) || null;
    hoverInteractive = Boolean(interactiveEl);
    hoverSoft = Boolean(targetEl?.closest(".project-visual, .media-frame, .case-story-grid article"));

    const bounds = layer.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const timestamp = performance.now();
    if (!active) {
      pointer = { x, y };
      center = { x, y };
      active = true;
      lastMove = timestamp;
      idleSince = timestamp;
      velocity = 0;
      evaluateState(timestamp);
      orbExpand = orbTargetExpand;
    } else {
      const delta = Math.max(10, timestamp - lastMove);
      const measuredVelocity = Math.hypot(x - pointer.x, y - pointer.y) / delta * 16.7;
      velocity = velocity * 0.52 + measuredVelocity * 0.48;
      if (measuredVelocity > 1.2) idleSince = timestamp;
      pointer = { x, y };
      lastMove = timestamp;
    }
    if (reducedMotion.matches) {
      evaluateState(timestamp);
      orbExpand = orbTargetExpand;
      draw(timestamp);
    } else {
      start();
    }
  }, { passive: true });

  document.addEventListener("pointerleave", clear);
  window.addEventListener("blur", clear);

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(layer);
  reducedMotion.addEventListener("change", () => {
    cancelAnimationFrame(frame);
    frame = 0;
    draw(performance.now());
    start();
  });
  document.addEventListener("visibilitychange", () => {
    visible = !document.hidden;
    if (!visible) clear();
    else start();
  });

  resize();

  const api = {
    setHeroWaveEvaluator(fn) {
      heroWaveEvaluator = typeof fn === "function" ? fn : null;
    },
    setModeDisabled(flag) {
      modeDisabled = Boolean(flag);
      if (modeDisabled) clear();
      else if (active) start();
    },
    getSnapshot() {
      return {
        visible,
        active,
        blocked,
        modeDisabled,
        interactive: hoverInteractive,
        soft: hoverSoft,
        expand: orbExpand,
        targetExpand: orbTargetExpand,
        width,
        height,
        center: { ...center },
      };
    },
  };

  window.__YUE_CURSOR_ORB__ = api;
  window.__YUE_PIXEL_TRAIL__ = api;
})();
