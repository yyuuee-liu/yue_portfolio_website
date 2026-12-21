(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarsePointer = window.matchMedia("(pointer: coarse)");
  const hero = document.querySelector(".os-hero");
  const floatingAgent = document.querySelector("#agent-fab");
  let pixelFieldController = null;

  const siteHeader = document.querySelector("#site-header");
  let heroPastThreshold = false;
  function syncScrolledHeader() {
    const scrolledDown = window.scrollY > 28 || heroPastThreshold;
    siteHeader?.classList.toggle("is-scrolled", scrolledDown);
  }
  window.addEventListener("scroll", syncScrolledHeader, { passive: true });
  syncScrolledHeader();

  if (hero && floatingAgent) {
    const fabObserver = new IntersectionObserver(
      ([entry]) => {
        heroPastThreshold = entry.intersectionRatio < 0.22;
        floatingAgent.classList.toggle("visible", heroPastThreshold);
        syncScrolledHeader();
      },
      { threshold: [0, 0.22, 0.5] },
    );
    fabObserver.observe(hero);
  }

  /* 共享：海浪底部衔接的浅蓝→纯白柔和背景光谱（剔除浓粉与黄橙，通透轻盈护眼） */
  const PASTEL_FOIL_STOPS = [
    [206, 232, 255], // 清澈冰雾浅蓝
    [192, 224, 255], // 澄澈天水蓝
    [224, 240, 255], // 柔和淡天蓝
    [244, 249, 255], // 微蓝珠光白
    [255, 255, 255], // 纯净白
  ];

  function samplePastelStops(t) {
    const clamped = Math.max(0, Math.min(1, t));
    const scaled = clamped * (PASTEL_FOIL_STOPS.length - 1);
    const idx = Math.min(PASTEL_FOIL_STOPS.length - 2, Math.floor(scaled));
    const frac = scaled - idx;
    const a = PASTEL_FOIL_STOPS[idx];
    const b = PASTEL_FOIL_STOPS[idx + 1];
    return [
      a[0] + (b[0] - a[0]) * frac,
      a[1] + (b[1] - a[1]) * frac,
      a[2] + (b[2] - a[2]) * frac,
    ];
  }

  /* 共享：海浪波纹几何函数 */
  const heroWaveNoise = (x, y, time) => Math.sin(x * 7.4 + time * 0.55) * 0.14
    + Math.sin(x * 17 - time * 0.9) * 0.075
    + Math.cos(x * 11 + y * 10 + time * 0.5) * 0.05;

  const heroWaveState = {
    phase: 0,
    mouseX: 0.65,
    mouseY: 0.45,
    vx: 0,
    vy: 0,
    strength: 0,
    width: 1,
    height: 1,
  };

  function evalHeroWaveSample(nx, ny) {
    const t = heroWaveState.phase;
    let waveY = 0.56 + heroWaveNoise(nx, ny, t);
    let waveSurge = 0;
    let widthScale = 1 + 0.16 * Math.sin(nx * 4.2 - t * 0.42);
    if (heroWaveState.strength > 0.004) {
      const aspect = Math.max(1, heroWaveState.width) / Math.max(1, heroWaveState.height);
      const dxA = (nx - heroWaveState.mouseX) * aspect;
      const dyA = ny - heroWaveState.mouseY;
      const orbDist = Math.hypot(dxA, dyA);
      // 扩大扰动半径与振幅：光标靠近时明显排开浪脊、泛起宽幅同心水波，滑动带出浪涌与星屑飞溅
      const widePush = Math.exp(-(orbDist * orbDist) / 0.105) * heroWaveState.strength;
      const tightCore = Math.exp(-(orbDist * orbDist) / 0.036) * heroWaveState.strength;
      const speedBoost = 1 + Math.min(1.4, Math.hypot(heroWaveState.vx, heroWaveState.vy) * 32);
      const repel = (dyA / Math.sqrt(dyA * dyA + 0.0045)) * 0.105 * tightCore * speedBoost;
      const ripple = 0.165 * widePush * speedBoost * Math.sin(orbDist * 22 - t * 4.4);
      const wake = heroWaveState.vy * 1.45 * widePush;
      waveY += repel + ripple + wake;
      waveSurge = widePush * speedBoost;
      widthScale *= 1 + 0.34 * tightCore;
    }
    return { waveY, widthScale, waveSurge };
  }

  function evalPastelFoilRGB(nx, ny, t, scrollRatio = 0) {
    // 海浪下方：浅天蓝柔和衔接；再往下及滚动至作品区时转为带有浅色流动噪点云雾的洁净白底
    const flow = 0.08 * Math.sin(nx * 3.6 + t * 0.34) + 0.06 * Math.cos(nx * 2.1 - t * 0.26);
    const heroFade = Math.max(0, 1 - scrollRatio * 1.15);
    const blueBand = Math.max(0, 1 - Math.max(0, ny - 0.16 + flow) / 0.72);
    const mistStrength = blueBand * (0.14 + 0.86 * heroFade);

    // 浅色流动微雾（冰蓝 / 淡丁香 / 薄荷冰青 / 柔樱雾，极轻盈 5%~11% 波动）
    const cloudDrift = 0.5 + 0.5 * Math.sin(nx * 5.2 + Math.cos(ny * 4.1 - t * 0.42) * 0.9 + t * 0.32)
      * Math.cos(ny * 4.6 + Math.sin(nx * 3.7 + t * 0.35) * 0.8 - t * 0.24);
    const tintPhase = Math.max(0, Math.min(1, 0.22 + 0.48 * (1 - mistStrength) + 0.18 * (cloudDrift - 0.5)));
    const [br, bg, bb] = samplePastelStops(tintPhase);
    const grainTintR = 232 + 12 * Math.sin(nx * 6.4 + t * 0.38);
    const grainTintG = 240 + 10 * Math.cos(ny * 5.8 - t * 0.32);
    const grainTintB = 254;
    const baseDrift = cloudDrift * (0.045 + 0.035 * (1 - heroFade));

    const r0 = 255 + (grainTintR - 255) * baseDrift;
    const g0 = 255 + (grainTintG - 255) * baseDrift;
    const b0 = 255 + (grainTintB - 255) * baseDrift;
    const mix = Math.min(1, mistStrength * 0.92);
    const r = r0 + (br - r0) * mix;
    const g = g0 + (bg - g0) * mix;
    const b = b0 + (bb - b0) * mix;
    return [r, g, b, mistStrength];
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  const pixelField = document.querySelector("#pixel-field");
  const themeToggle = document.querySelector("#theme-toggle");
  function applyTheme(mode) {
    const isDark = mode === "dark";
    if (isDark) {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    if (themeToggle) {
      themeToggle.setAttribute("aria-pressed", String(isDark));
      themeToggle.innerHTML = isDark ? "☀️ DAY <span>天幕</span>" : "🌙 NIGHT <span>极光</span>";
    }
    try {
      localStorage.setItem("yue_theme", isDark ? "dark" : "light");
    } catch (_) {}
  }
  try {
    const savedTheme = localStorage.getItem("yue_theme");
    applyTheme(savedTheme === "light" ? "light" : "dark");
  } catch (_) {
    applyTheme("dark");
  }
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
    });
  }

  const pauseMotion = document.querySelector("#pause-motion");

  if (hero && pixelField && pauseMotion) {
    const fieldContext = pixelField.getContext("2d", { alpha: true });
    const fluidCanvas = document.createElement("canvas");
    const fluidCtx = fluidCanvas.getContext("2d", { alpha: true });
    const BUF_W = 224;
    const BUF_H = 136;
    fluidCanvas.width = BUF_W;
    fluidCanvas.height = BUF_H;
    const fluidImg = fluidCtx.createImageData(BUF_W, BUF_H);
    const fluidData = fluidImg.data;

    let fieldWidth = 1;
    let fieldHeight = 1;
    let fieldDpr = 1;
    let fieldFrame = 0;
    let fieldPhase = 0;
    let fieldLastTime = 0;
    let fieldVisible = true;
    let fieldPaused = false;
    const fieldMouse = { x: 0.65, y: 0.45, active: false };
    const smoothMouse = { x: 0.65, y: 0.45, vx: 0, vy: 0, strength: 0 };
    const fieldStep = 8;

    /* 使用与全局光标同步的海浪几何函数 */
    const fieldNoise = heroWaveNoise;

    /* 纯净冷调光学全息色谱（彻底去掉橙黄色调，避免高亮闪烁与发脏） */
    const PRISM_STOPS = [
      [112, 244, 240], // 冰川透青
      [88, 182, 255],  // 澄澈天蓝
      [104, 122, 255], // 极光钴蓝
      [194, 114, 255], // 兰花紫罗兰
      [255, 112, 184], // 柔樱镭射粉
      [238, 244, 255], // 珠光冷白（经珠光白柔和过渡，绝无橙黄）
      [112, 244, 240],
    ];
    const PIXEL_PALETTE = [
      "#70f4f0", // 冰青
      "#5cb8ff", // 天蓝
      "#788aff", // 钴蓝
      "#c274ff", // 兰花紫
      "#ff74b8", // 柔樱粉
      "#f2f6ff", // 晶白点
    ];

    function sampleStops(stops, t) {
      const wrapped = ((t % 1) + 1) % 1;
      const scaled = wrapped * (stops.length - 1);
      const idx = Math.floor(scaled);
      const frac = scaled - idx;
      const a = stops[idx];
      const b = stops[idx + 1];
      return [
        a[0] + (b[0] - a[0]) * frac,
        a[1] + (b[1] - a[1]) * frac,
        a[2] + (b[2] - a[2]) * frac,
      ];
    }

    function drawPixelField() {
      const aspect = fieldWidth / Math.max(1, fieldHeight);
      const targetS = fieldMouse.active ? 1 : 0;
      smoothMouse.strength += (targetS - smoothMouse.strength) * 0.14;
      if (fieldMouse.active) {
        const nx = smoothMouse.x + (fieldMouse.x - smoothMouse.x) * 0.18;
        const ny = smoothMouse.y + (fieldMouse.y - smoothMouse.y) * 0.18;
        smoothMouse.vx = nx - smoothMouse.x;
        smoothMouse.vy = ny - smoothMouse.y;
        smoothMouse.x = nx;
        smoothMouse.y = ny;
      } else {
        smoothMouse.vx *= 0.85;
        smoothMouse.vy *= 0.85;
      }

      const t = fieldPhase;
      const mx = smoothMouse.x;
      const my = smoothMouse.y;
      const ms = smoothMouse.strength;

      heroWaveState.phase = t;
      heroWaveState.mouseX = mx;
      heroWaveState.mouseY = my;
      heroWaveState.vx = smoothMouse.vx;
      heroWaveState.vy = smoothMouse.vy;
      heroWaveState.strength = ms;
      heroWaveState.width = fieldWidth;
      heroWaveState.height = fieldHeight;

      /* 第 1 层：加宽海浪 + 深黑蓝波谷向下平顺渐变为浅蓝雾调，再自然淡入全局纯白底 */
      let ptr = 0;
      for (let py = 0; py < BUF_H; py += 1) {
        const ny = py / (BUF_H - 1);
        for (let px = 0; px < BUF_W; px += 1) {
          const nx = px / (BUF_W - 1);

          const { waveY, widthScale, waveSurge } = evalHeroWaveSample(nx, ny);
          const signed = ny - waveY;
          const signedW = signed / widthScale;

          // 上空设为透明，透出柔和的大气蓝紫粉渐变天幕，不再出现生硬纯白割裂
          let r = 244;
          let g = 247;
          let b = 255;

          // 柔化暗色核心避免“大虫子”既视感，转为通透珍珠蓝紫丝绸流体浪丘 + 柔和向下淡出
          const upperHalo = Math.exp(-((signedW + 0.058) ** 2) / 0.0155) * 0.62;
          const ridgeBand = smoothstep(-0.052, 0.042, signedW);
          const bottomFade = smoothstep(0.76, 0.98, ny);
          const darkFade = smoothstep(0.095, 0.245, signedW);
          const waveDissolve = Math.max(smoothstep(0.26, 0.54, signedW), bottomFade);

          // 1) 轻盈深钴蓝浪芯（比之前大幅柔化，带珍珠折射感而非沉重黑条）
          const darkCore = ridgeBand * (1 - darkFade) * (1 - bottomFade) * 0.68;
          if (darkCore > 0.005) {
            r = r + (46 - r) * darkCore;
            g = g + (68 - g) * darkCore;
            b = b + (146 - b) * darkCore;
          }

          // 2) 浪腹下缘向澄澈冰蓝与柔粉云雾过渡
          const blueWake = ridgeBand * smoothstep(0.075, 0.22, signedW) * (1 - waveDissolve);
          if (blueWake > 0.005) {
            const skyProgress = smoothstep(0.08, 0.44, signedW);
            const wr = 112 + (226 - 112) * skyProgress;
            const wg = 172 + (240 - 172) * skyProgress;
            const wb = 248 + (255 - 248) * skyProgress;
            r = r + (wr - r) * blueWake * 0.88;
            g = g + (wg - g) * blueWake * 0.88;
            b = b + (wb - b) * blueWake * 0.88;
          }

          // 3) 浪尖上方晕染的彩色雾光过渡带
          const haloStrength = upperHalo * (1 - ridgeBand * 0.48) * (1 - waveDissolve);
          if (haloStrength > 0.005) {
            const haloPhase = nx * 1.15 - t * 0.22 - 0.08;
            const [hr, hg, hb] = sampleStops(PRISM_STOPS, haloPhase);
            r = r + (hr * 0.74 + 246 * 0.26 - r) * haloStrength * 0.62;
            g = g + (hg * 0.74 + 248 * 0.26 - g) * haloStrength * 0.62;
            b = b + (hb * 0.74 + 255 * 0.26 - b) * haloStrength * 0.62;
          }

          // 4) 丝绸全息虹彩浪脊，受光标扰动处同步激发更明显的流光涌动
          const crestBand = Math.exp(-((signedW + 0.006) ** 2) / 0.0115);
          const upperColorGlow = Math.exp(-((signedW + 0.048) ** 2) / 0.0095) * 0.62 * (1 - bottomFade);
          const lowerGlow = Math.exp(-((signedW - 0.068) ** 2) / 0.011) * 0.36 * (1 - darkFade * 0.7) * (1 - waveDissolve);
          const surgeGlow = Math.min(0.32, waveSurge * 0.26) * crestBand;
          const laserLum = Math.min(1, crestBand * 0.90 + upperColorGlow * 0.70 + lowerGlow + surgeGlow) * (1 - bottomFade);
          if (laserLum > 0.01) {
            const prismPhase = nx * 1.15 - t * 0.22 + signedW * 2.2 + waveSurge * 0.24 + 0.12 * Math.sin(nx * 5 + t * 0.6);
            const [pr, pg, pb] = sampleStops(PRISM_STOPS, prismPhase);
            const pearl = Math.pow(crestBand, 2.0) * 0.36;
            const lr = pr + (255 - pr) * pearl;
            const lg = pg + (254 - pg) * pearl;
            const lb = pb + (255 - pb) * pearl;
            const screenStrength = 0.56 + 0.28 * darkCore;
            const sr = 255 - (255 - r) * (1 - (lr / 255) * laserLum * screenStrength);
            const sg = 255 - (255 - g) * (1 - (lg / 255) * laserLum * screenStrength);
            const sb = 255 - (255 - b) * (1 - (lb / 255) * laserLum * screenStrength);
            const tintedR = r + (lr - r) * (1 - darkCore * 0.55) * laserLum * 0.58;
            const tintedG = g + (lg - g) * (1 - darkCore * 0.55) * laserLum * 0.58;
            const tintedB = b + (lb - b) * (1 - darkCore * 0.55) * laserLum * 0.58;
            r = sr * (0.42 + 0.58 * darkCore) + tintedR * (0.58 * (1 - darkCore));
            g = sg * (0.42 + 0.58 * darkCore) + tintedG * (0.58 * (1 - darkCore));
            b = sb * (0.42 + 0.58 * darkCore) + tintedB * (0.58 * (1 - darkCore));
          }

          // 透明融合：仅在有浪体/云雾处显色，上空透明透出大气渐变背景
          const presence = Math.max(darkCore * 1.15, blueWake * 0.92, haloStrength * 0.85, laserLum * 0.92);
          const alpha = Math.min(1, presence) * (1 - waveDissolve);

          fluidData[ptr] = r > 255 ? 255 : r < 0 ? 0 : r;
          fluidData[ptr + 1] = g > 255 ? 255 : g < 0 ? 0 : g;
          fluidData[ptr + 2] = b > 255 ? 255 : b < 0 ? 0 : b;
          fluidData[ptr + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
          ptr += 4;
        }
      }

      fluidCtx.putImageData(fluidImg, 0, 0);
      fieldContext.clearRect(0, 0, fieldWidth, fieldHeight);
      fieldContext.imageSmoothingEnabled = true;
      fieldContext.imageSmoothingQuality = "high";
      fieldContext.drawImage(fluidCanvas, 0, 0, fieldWidth, fieldHeight);

      /* 第 2 层：浪脊点彩像素 + 细腻 ASCII 字符场（参考图 3 字符点阵空气感） */
      const ASCII_GLYPHS = ["+", ":", "·", "0", "1", "/"];
      const columns = Math.ceil(fieldWidth / fieldStep);
      const rows = Math.ceil(fieldHeight / fieldStep);

      for (let row = 0; row < rows; row += 1) {
        const y = row * fieldStep;
        const ny = y / fieldHeight;
        for (let column = 0; column < columns; column += 1) {
          const x = column * fieldStep;
          const nx = x / fieldWidth;

          const { waveY, widthScale, waveSurge } = evalHeroWaveSample(nx, ny);
          const signed = ny - waveY;
          const signedW = signed / widthScale;
          const nearWave = signedW > -0.18 && signedW < 0.24 && ny < 0.92;
          if (!nearWave) continue;

          const randomBase = Math.sin(column * 127.1 + row * 311.7) * 43758.5453;
          const random = randomBase - Math.floor(randomBase);
          const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + column * 0.45 - row * 0.33 + random * 6.28);

          const bandStrength = Math.max(0, 1 - Math.abs(signedW - 0.01) / 0.19);
          const surgeScatter = Math.min(0.24, waveSurge * 0.22);
          if (random > 0.91 - bandStrength * 0.40 - surgeScatter) {
            const pIdx = Math.floor(((nx * 1.4 - t * 0.22 + waveSurge * 0.25 + random * 0.65) % 1 + 1) % 1 * PIXEL_PALETTE.length);
            const size = (bandStrength > 0.55 || waveSurge > 0.45) && random > 0.84 ? fieldStep - 2 : (pulse > 0.62 ? 4 : 2.5);
            fieldContext.globalAlpha = Math.min(0.92, 0.30 + bandStrength * 0.52 + waveSurge * 0.16);
            fieldContext.fillStyle = signedW < -0.07 && random < 0.78 ? "#7a8ec8" : PIXEL_PALETTE[pIdx];
            fieldContext.fillRect(
              x + (fieldStep - size) * 0.5,
              y + (fieldStep - size) * 0.5,
              size,
              size,
            );
          } else if (signedW < 0.04 && signedW > -0.15 && random < 0.14) {
            fieldContext.globalAlpha = 0.42 * bandStrength;
            fieldContext.fillStyle = "#5c6c9a";
            fieldContext.font = "8px monospace";
            const gIdx = Math.floor(random * 100) % ASCII_GLYPHS.length;
            fieldContext.fillText(ASCII_GLYPHS[gIdx], x + 1, y + 6);
          }
        }
      }
      fieldContext.globalAlpha = 1;
    }

    function resizePixelField() {
      const bounds = hero.getBoundingClientRect();
      fieldWidth = Math.max(1, bounds.width);
      fieldHeight = Math.max(1, bounds.height);
      fieldDpr = Math.min(window.devicePixelRatio || 1, 2);
      pixelField.width = Math.round(fieldWidth * fieldDpr);
      pixelField.height = Math.round(fieldHeight * fieldDpr);
      fieldContext.setTransform(fieldDpr, 0, 0, fieldDpr, 0, 0);
      drawPixelField();
    }

    function animatePixelField(timestamp) {
      fieldFrame = 0;
      if (!fieldVisible || fieldPaused || reducedMotion.matches) return;
      if (timestamp - fieldLastTime >= 33) {
        fieldPhase += Math.min((timestamp - fieldLastTime) / 1000, 0.06) * 0.44;
        fieldLastTime = timestamp;
        drawPixelField();
      }
      fieldFrame = requestAnimationFrame(animatePixelField);
    }

    function updatePixelField() {
      cancelAnimationFrame(fieldFrame);
      fieldFrame = 0;
      if (fieldVisible && !fieldPaused && !reducedMotion.matches) {
        fieldLastTime = performance.now();
        fieldFrame = requestAnimationFrame(animatePixelField);
      } else {
        drawPixelField();
      }
    }

    window.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const bounds = hero.getBoundingClientRect();
      if (bounds.bottom <= -140 || bounds.top >= window.innerHeight + 140) {
        fieldMouse.active = false;
        return;
      }
      fieldMouse.x = (event.clientX - bounds.left) / Math.max(1, bounds.width);
      fieldMouse.y = (event.clientY - bounds.top) / Math.max(1, bounds.height);
      fieldMouse.active = event.clientY <= bounds.bottom + 120;
      if (fieldPaused || reducedMotion.matches) drawPixelField();
    }, { passive: true });
    document.addEventListener("pointerleave", () => {
      fieldMouse.active = false;
      if (fieldPaused || reducedMotion.matches) drawPixelField();
    });
    pauseMotion.addEventListener("click", () => {
      fieldPaused = !fieldPaused;
      pauseMotion.textContent = fieldPaused ? "继续流动" : "暂停流动";
      pauseMotion.setAttribute("aria-pressed", String(fieldPaused));
      updatePixelField();
    });

    const fieldResizeObserver = new ResizeObserver(resizePixelField);
    fieldResizeObserver.observe(hero);
    const fieldIntersectionObserver = new IntersectionObserver(([entry]) => {
      fieldVisible = entry.isIntersecting;
      updatePixelField();
    }, { threshold: 0 });
    fieldIntersectionObserver.observe(hero);
    reducedMotion.addEventListener("change", updatePixelField);
    document.addEventListener("visibilitychange", () => {
      const bounds = hero.getBoundingClientRect();
      fieldVisible = !document.hidden && bounds.bottom > 0 && bounds.top < window.innerHeight;
      updatePixelField();
    });

    pixelFieldController = {
      getSnapshot() {
        return {
          visible: fieldVisible,
          paused: fieldPaused,
          phase: fieldPhase,
          mouseActive: fieldMouse.active,
          step: fieldStep,
        };
      },
    };

    resizePixelField();
    updatePixelField();
    window.__YUE_FIELD__ = pixelFieldController;

    /* 向全站共享光标引擎提供海浪接近度（触发放大）与深浪暗度（反转白核） */
    window.__YUE_CURSOR_ORB__?.setHeroWaveEvaluator((clientX, clientY, needProximity, orbMaxRadius = 0) => {
      const heroBounds = hero.getBoundingClientRect();
      if (needProximity) {
        if (heroBounds.bottom <= 0 || heroBounds.top >= window.innerHeight) return { proximity: 0 };
        const hw = Math.max(1, heroBounds.width);
        const hh = Math.max(1, heroBounds.height);
        const nx = Math.max(0, Math.min(1, (clientX - heroBounds.left) / hw));
        const ny = (clientY - heroBounds.top) / hh;
        if (ny < -0.05 || ny > 1.05) return { proximity: 0 };
        const { waveY, widthScale } = evalHeroWaveSample(nx, Math.max(0, Math.min(1, ny)));
        const signedW = (ny - waveY) / widthScale;
        const aboveFade = smoothstep(-0.26, -0.06, signedW);
        const belowFade = 1 - smoothstep(0.24, 0.44, signedW);
        const bottomClip = 1 - smoothstep(0.86, 1.0, ny);
        return { proximity: aboveFade * belowFade * bottomClip };
      }

      if (heroBounds.bottom <= clientY - orbMaxRadius || heroBounds.top >= clientY + orbMaxRadius) return null;
      const hw = Math.max(1, heroBounds.width);
      const hh = Math.max(1, heroBounds.height);
      return {
        evalDarkness(px, py) {
          if (py < heroBounds.top || py > heroBounds.bottom) return 0;
          const nx = Math.max(0, Math.min(1, (px - heroBounds.left) / hw));
          const ny = Math.max(0, Math.min(1, (py - heroBounds.top) / hh));
          const { waveY, widthScale } = evalHeroWaveSample(nx, ny);
          const signedW = (ny - waveY) / widthScale;
          const ridgeBand = smoothstep(-0.044, 0.036, signedW);
          const bottomFade = smoothstep(0.80, 0.99, ny);
          const darkFade = smoothstep(0.115, 0.245, signedW);
          return ridgeBand * (1 - darkFade) * (1 - bottomFade) * 0.98;
        },
      };
    });
  }

  const archiveSurface = document.querySelector(".archive-surface");
  const archiveFieldLayer = document.querySelector(".archive-field-layer");
  const archiveField = document.querySelector("#archive-field");

  if (archiveSurface && archiveFieldLayer && archiveField) {
    const archiveContext = archiveField.getContext("2d", { alpha: true });
    const arcCanvas = document.createElement("canvas");
    const arcCtx = arcCanvas.getContext("2d", { alpha: false });
    const ARC_W = 192;
    const ARC_H = 112;
    arcCanvas.width = ARC_W;
    arcCanvas.height = ARC_H;
    const arcImg = arcCtx.createImageData(ARC_W, ARC_H);
    const arcData = arcImg.data;

    let archiveWidth = 1;
    let archiveHeight = 1;
    let archiveDpr = 1;
    let archiveFrame = 0;
    let archivePhase = 0;
    let archiveLastTime = 0;
    let archiveVisible = false;
    const archiveStep = 9;
    const NOISE_PALETTE = [
      "#cfe7ff", // 清透冰蓝噪点
      "#d5e2ff", // 浅矢车菊蓝
      "#e2dcff", // 浅丁香紫雾
      "#f2e2f6", // 极浅粉雾
      "#cceff2", // 浅冰薄荷青
      "#b7dcff", // 轻亮天蓝点
    ];

    function drawArchiveField() {
      const t = archivePhase;
      /* 保持画布背景完全透明，让底层全屏大气蓝紫柔雾天幕在滚动全页时持续常驻，仅在其上绘制细腻流动有机微噪点 */
      archiveContext.clearRect(0, 0, archiveWidth, archiveHeight);

      /* 浅白底面上细腻流动的浅色有机噪点（随流体包络缓缓明灭漂移，护眼有质感） */
      const columns = Math.ceil(archiveWidth / archiveStep);
      const rows = Math.ceil(archiveHeight / archiveStep);
      for (let row = 0; row < rows; row += 1) {
        const y = row * archiveStep;
        const ny = y / archiveHeight;
        for (let column = 0; column < columns; column += 1) {
          const x = column * archiveStep;
          const nx = x / archiveWidth;

          const cloud = 0.5 + 0.5 * Math.sin(nx * 5.0 + Math.cos(ny * 4.2 - t * 0.42) * 0.9 + t * 0.28)
            * Math.cos(ny * 4.6 + Math.sin(nx * 3.5 + t * 0.36) * 0.8 - t * 0.22);

          const randomBase = Math.sin(column * 127.1 + row * 311.7) * 43758.5453;
          const random = randomBase - Math.floor(randomBase);
          // 越在漂移噪点云带上，细腻浅色颗粒出现概率略高，其余区域极稀疏点缀
          const threshold = 0.935 - cloud * 0.075;
          if (random < threshold) continue;

          const shimmer = 0.5 + 0.5 * Math.sin(t * 1.4 + random * 18.8 + column * 0.19 - row * 0.23);
          const fadeVis = 0.16 + 0.34 * shimmer * (0.55 + 0.45 * cloud);
          const colorIdx = Math.floor(((random * 3.7 + nx * 0.6 + ny * 0.4 + t * 0.08) % 1 + 1) % 1 * NOISE_PALETTE.length);
          const size = random > 0.986 ? 2.5 : (shimmer > 0.65 ? 2 : 1.5);
          const jx = (random - 0.5) * 4;
          const jy = (((random * 17.3) % 1) - 0.5) * 4;

          archiveContext.globalAlpha = fadeVis;
          archiveContext.fillStyle = NOISE_PALETTE[colorIdx];
          archiveContext.fillRect(x + jx, y + jy, size, size);
        }
      }
      archiveContext.globalAlpha = 1;
    }

    function resizeArchiveField() {
      const bounds = archiveFieldLayer.getBoundingClientRect();
      archiveWidth = Math.max(1, bounds.width);
      archiveHeight = Math.max(1, bounds.height);
      archiveDpr = Math.min(window.devicePixelRatio || 1, 2);
      archiveField.width = Math.round(archiveWidth * archiveDpr);
      archiveField.height = Math.round(archiveHeight * archiveDpr);
      archiveContext.setTransform(archiveDpr, 0, 0, archiveDpr, 0, 0);
      drawArchiveField();
    }

    function animateArchiveField(timestamp) {
      archiveFrame = 0;
      if (!archiveVisible || reducedMotion.matches) return;
      if (timestamp - archiveLastTime >= 40) {
        archivePhase += Math.min((timestamp - archiveLastTime) / 1000, 0.08) * 0.34;
        archiveLastTime = timestamp;
        drawArchiveField();
      }
      archiveFrame = requestAnimationFrame(animateArchiveField);
    }

    function updateArchiveField() {
      cancelAnimationFrame(archiveFrame);
      archiveFrame = 0;
      if (archiveVisible && !reducedMotion.matches && !document.hidden) {
        archiveLastTime = performance.now();
        archiveFrame = requestAnimationFrame(animateArchiveField);
      } else {
        drawArchiveField();
      }
    }

    const archiveResizeObserver = new ResizeObserver(resizeArchiveField);
    archiveResizeObserver.observe(archiveFieldLayer);
    // 统一背景画布贯通首屏下半区与全页，始终与页面同频呼吸
    archiveVisible = true;
    reducedMotion.addEventListener("change", updateArchiveField);
    document.addEventListener("visibilitychange", updateArchiveField);

    resizeArchiveField();
    updateArchiveField();
    window.__YUE_ARCHIVE_FIELD__ = {
      getSnapshot() {
        return {
          visible: archiveVisible,
          phase: archivePhase,
          width: archiveWidth,
          height: archiveHeight,
          step: archiveStep,
        };
      },
    };
  }


  const panel = document.querySelector("#agent-panel");
  const scrim = document.querySelector("#agent-scrim");
  const fab = document.querySelector("#agent-fab");
  const messages = document.querySelector("#agent-messages");
  const input = document.querySelector("#agent-text");
  let lastAgentTrigger = null;
  let closingTimer = 0;

  const agentIsOpen = () => panel?.classList.contains("open");

  function getPanelFocusables() {
    return [...panel.querySelectorAll("button:not([disabled]), a[href], input:not([disabled])")];
  }

  function openAgent(trigger) {
    if (!panel || !scrim || !fab) return;
    window.clearTimeout(closingTimer);
    lastAgentTrigger = trigger || document.activeElement;
    panel.hidden = false;
    scrim.hidden = false;
    panel.setAttribute("aria-hidden", "false");
    fab.setAttribute("aria-expanded", "true");
    document.body.classList.add("agent-open");

    requestAnimationFrame(() => {
      panel.classList.add("open");
      scrim.classList.add("open");
      input.focus();
    });
  }

  function closeAgent() {
    if (!panel || !scrim || !fab || !agentIsOpen()) return;
    panel.classList.remove("open");
    scrim.classList.remove("open");
    panel.setAttribute("aria-hidden", "true");
    fab.setAttribute("aria-expanded", "false");
    document.body.classList.remove("agent-open");
    closingTimer = window.setTimeout(() => {
      panel.hidden = true;
      scrim.hidden = true;
      if (lastAgentTrigger instanceof HTMLElement) lastAgentTrigger.focus();
    }, reducedMotion.matches ? 0 : 170);
  }

  ["agent-nav", "field-agent", "contact-agent", "agent-fab"].forEach((id) => {
    const trigger = document.getElementById(id);
    trigger?.addEventListener("click", () => openAgent(trigger));
  });
  document.querySelector("#agent-close")?.addEventListener("click", closeAgent);
  scrim?.addEventListener("click", closeAgent);

  document.addEventListener("keydown", (event) => {
    if (!agentIsOpen()) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeAgent();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = getPanelFocusables();
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  function answerFor(question) {
    if (/^(你好|您好|哈喽|嗨|hi|hello|hey|在吗|有人吗)/i.test(question.trim())) {
      return {
        text: "你好呀！我是刘樾（Yue）的个人档案导览员。你可以直接问我她的核心项目（如 Wipey 机器人、生成世、络图、镜海 OC 桌宠）、AI 产品经理实习亮点、56 幅原创插画画廊，或者直接点下方链接查看她的一页纸 A4 简历。",
        href: "resume.html",
        linkLabel: "查看一页简历 / 导出 PDF ↗",
      };
    }
    if (/你是谁|介绍.*自己|关于.*yue|关于.*刘樾|核心优势|亮点|为什么|适合.*pm|产品经理/i.test(question)) {
      return {
        text: "刘樾是清华大学信息艺术设计本硕（本科 GPA 3.94），兼具 AI 产品定义、交互研究与 Vibe Coding 全栈落地能力：既做过 HRI 2027 已收录共同一作具身机器人 Wipey、清华 HCI 实验室 AI 搜索 PolyAI，也独立开发并连续日用 99 天的 AI 效率桌宠，同时运营 1.4w+ 粉小红书账号。",
        href: "about.html",
        linkLabel: "查看完整个人档案 ↗",
      };
    }
    if (/游戏|snake|贪吃蛇|duel/i.test(question)) {
      return {
        text: "这是 YUE_OS 里的 60 秒像素贪吃蛇。方向键、WASD 或屏幕方向键都能玩；撞了只扣 1 分，不至于一失手就被请出场。",
      };
    }
    if (/天工|赋形|omni|霁月|惊鸿|玉衡|外观设计|人形机器人/i.test(question)) {
      return {
        text: "《天工赋形 · OMNI 机器人外观设计》基于 1.35 米天工 Omni 小型人形机器人平台，在不改动关节轴心与运动包络的前提下重构视觉比例，并延展出「霁月（亲和陪伴）」「惊鸿（敏捷展示）」「玉衡（东方秩序）」三套场景化产品身份。",
        href: "case-tiangong.html#project",
        linkLabel: "查看天工赋形完整案例 ↗",
      };
    }
    if (/wipey|白板|机器人|hri|擦除/i.test(question)) {
      return {
        text: "Wipey（2026.11）是 HRI 2027 已收录共同第一作者项目，Yue 独立完成了全部软硬件原型与中控台实现；在清华 N=20 对照实验中，选择性擦除让续写参与率从 33.3% 提升至 63.6%。",
        href: "case-wipey.html#project",
        linkLabel: "查看 Wipey 完整案例 ↗",
      };
    }
    if (/镜海|桌宠|oc|陪伴|番茄钟/i.test(question)) {
      return {
        text: "《镜海 OC 桌宠》是 Yue 独立设计与全栈开发的 Electron 本地优先 AI 陪伴与专注应用，本人累计专注约 213 小时、完成 79 项待办，核心亮点包括防刷激励机制（每日上限 10 点、按键代币仅换外观）、本地剧情上下文选择器与本地隐私保护。",
        href: "case-jinghai.html#project",
        linkLabel: "查看镜海桌宠案例 ↗",
      };
    }
    if (/络图|morph|教学|平台/i.test(question)) {
      return {
        text: "《络图 / MORPH LAB》是学院重点 AI + Design 智能教学与创作平台，Yue 负责全套 UI 视觉规范与部分信息架构，串联双模 AI 入口、知识图谱原子课、AI 编排入课、工具广场与 Remix 社区。",
        href: "case-morphlab.html#project",
        linkLabel: "查看络图完整案例 ↗",
      };
    }
    if (/生成世|genworld|剧本|叙事/i.test(question)) {
      return {
        text: "《生成世 GEN-WORLD》（2025.08–2026.09）是 PGC AI 原生互动小说平台（清华智理杯 1/109、百度文心路演冠军），Yue 负责编辑器 UI（将分支拆为触发条件与目标场景、提出横向剧情看板）与移动端绿色定稿视觉迭代，内测版已部署。",
        href: "case-genworld.html#project",
        linkLabel: "查看生成世案例 ↗",
      };
    }
    if (/抚弦|古琴|减字|毕设|装置/i.test(question)) {
      return {
        text: "《抚弦成字》（2026 清华大学优秀毕业成果）是 Yue 独立完成的古琴减字谱软硬全链路交互装置，融合压电传感、视觉识别、Python、Kontakt 与 Unity 实时视听长卷。",
        href: "case.html#project",
        linkLabel: "查看抚弦成字案例 ↗",
      };
    }
    if (/poly|搜索|实验室|选型/i.test(question)) {
      return {
        text: "Yue 自 2025.12 起在清华大学人机交互与普适计算实验室担任 PolyAI（AI 工具选型与多模型实时对比）交互设计实习生，测试文本/图像/任务管理/音频四类任务推荐效果，归纳任务错配、排序不当、工具不可用三类偏差并提出标签化与同模型聚合展示改版建议。",
        href: "about.html",
        linkLabel: "查看完整实习档案 ↗",
      };
    }
    if (/么么卡|游戏|慢生活|isekai|fairygui/i.test(question)) {
      return {
        text: "2025.05–2025.09，Yue 在么么卡游戏公司《Isekai: Slow Life》（《异世界慢生活》）研发部担任交互设计实习生，重构旧版名片视觉层级、强化添加好友/查资料/拉黑社交入口，并用 FairyGUI 推进组件复用规范与多语言适配。",
        href: "about.html",
        linkLabel: "查看完整实习档案 ↗",
      };
    }
    if (/nava|节律|睡眠|tomo/i.test(question)) {
      return {
        text: "《NAVA 智能节律系统》围绕睡眠、运动、专注、情绪四大维度，联动 Apple Watch 同步与 AI 助手 TOMO 输出温和反馈，已完成 Web 与移动端高保真设计。",
        href: "case-nava.html#project",
        linkLabel: "查看 NAVA 详情页 ↗",
      };
    }
    if (/tessera|a2ui|职业/i.test(question)) {
      return {
        text: "《Tessera Career Lab》是 Yue 独立探索的 A2UI v0.9 生成式界面协议实验原型，验证了四态用户记忆纠偏、组件预算控制与真实 JD 结构化抽取。",
        href: "case-tessera.html#project",
        linkLabel: "查看 Tessera 详情页 ↗",
      };
    }
    if (/aigue|吵架|复盘|情绪/i.test(question)) {
      return {
        text: "《AIgue 吵架复盘机》用争吵录音时间轴与“情绪 Mood + 深层动机 Intention”双圆盘引导自我复盘，并按关系角色生成六维表达雷达图。",
        href: "case-aigue.html#project",
        linkLabel: "查看 AIgue 详情页 ↗",
      };
    }
    if (/唱片|马丁|黑胶|suno/i.test(question)) {
      return {
        text: "《马丁·黑胶的唱片店》串联 ChatGPT、ComfyUI 与 Suno AI，把提示词参数藏进与复古店主的深夜对话中，定制专属磁带与黑胶唱片。",
        href: "case-vinyl.html#project",
        linkLabel: "查看唱片店详情页 ↗",
      };
    }
    if (/语音|粒子|touchdesigner|3d/i.test(question)) {
      return {
        text: "《语音实时交互生成模型》在本地 RTX 4070 上打通语音转写 → LLM → ComfyUI 图转 3D → TouchDesigner 粒子渲染，实现 5–7 秒端到端闭环。",
        href: "case-voice3d.html#project",
        linkLabel: "查看语音 3D 详情页 ↗",
      };
    }
    if (/佛手印|如是我身|手势/i.test(question)) {
      return {
        text: "《如是我身 · 佛手印》以五种传统佛学手印驱动双投影水镜空间的分支剧情，让观众用身体手势触发不同心境并达成圆满背光结局。",
        href: "case-foshouyin.html#project",
        linkLabel: "查看佛手印详情页 ↗",
      };
    }
    if (/植物|漂流|火星|元语言|空间站/i.test(question)) {
      return {
        text: "Yue 完成了《漂流植物倡议》（植物电信号 + NASA 火星气象 + 多 Agent 辩论与元语言）及其深空延伸《漂流植物空间站》三层垂直共生架构。",
        href: "case-drifting.html#project",
        linkLabel: "查看漂流植物倡议 ↗",
      };
    }
    if (/镜像|水远|山遥|arduino/i.test(question)) {
      return {
        text: "在 Arduino 实体装置方向，Yue 创作了探讨规范内化的《镜像协议》和以青绿山水光敏互亮为核心的《水远山遥》。",
        href: "case-mirror.html#project",
        linkLabel: "查看镜像协议详情页 ↗",
      };
    }
    if (/简历|pdf|求职|实习意向|resume|cv/i.test(question)) {
      return {
        text: "Yue 目前正在寻找北京地区的 AI 产品经理实习机会（大模型应用 / AI 交互 / 创作与陪伴方向）。你可以在线查看她的一页纸 A4 瑞士网格简历，并一键导出为 PDF 或切换纯黑白打印版。",
        href: "resume.html",
        linkLabel: "打开一页简历 / 导出 PDF ↗",
      };
    }
    if (/插画|画廊|绘画|原画|画作|gallery|illustration/i.test(question)) {
      return {
        text: "站内已开设专属「原创插画画廊」，收录 56 幅个人原创角色设定、概念立绘与氛围插画，支持按横竖画幅筛选与点击全屏高清灯箱浏览。",
        href: "gallery.html",
        linkLabel: "进入原创插画画廊（56 幅）↗",
      };
    }
    if (/小红书|自媒体|内容|创作者|粉丝|xhs/i.test(question)) {
      return {
        text: "Yue 独立运营小红书账号已积累 1.4w+ 粉丝、13w+ 赞藏，具备成熟的 C 端内容网感与视觉表达力；你可以直接访问她的主页查看过往内容。",
        href: "https://xhslink.com/o/5X2h5Wp09p4",
        linkLabel: "访问小红书主页 ↗",
      };
    }
    if (/联系|邮箱|邮件|github|代码|contact/i.test(question)) {
      return {
        text: "可以通过邮箱 yue1586315796@gmail.com 联系 Yue，或直接访问她的 GitHub（github.com/yyuuee-liu）查看开源代码。",
        href: "mailto:yue1586315796@gmail.com",
        linkLabel: "写封邮件 ↗",
      };
    }
    if (/教育|清华|学校|学历|2028/i.test(question)) {
      return {
        text: "Yue 是 2028 届硕士研究生：2022.09—2026.06 本科毕业于清华大学美术学院艺术与科技（信息艺术设计系，GPA 3.94/4.00），2026.09—2028.06 于同院系攻读信息艺术设计硕士，获清华大学优秀毕业成果与优良本科毕业生。",
      };
    }
    if (/技能|技术|工具|开发/i.test(question)) {
      return {
        text: "她兼具 AI 产品思维、交互设计与全栈原型实现能力，涵盖交互流程、用户测试与对照实验、Prompt/Context 治理、Python、JavaScript/TypeScript、Electron、Figma、FairyGUI、Unity 与 ESP32。",
      };
    }
    if (/ai|产品|项目|经历/i.test(question)) {
      return {
        text: "首页直接收录了全部 16 个独立图文案例，涵盖 Wipey（HRI 2027 已收录共同一作）、生成世、络图、镜海 OC 桌宠、抚弦成字、天工赋形、NAVA、AIgue、佛手印与漂流植物系列，点击任意卡片即可进入详情页。",
        href: "#work",
        linkLabel: "浏览首页全部 15 项作品 ↓",
      };
    }
    return {
      text: "我可以帮你快速了解刘樾的 AI 产品与交互经历！你可以试试问：「导出简历」「核心优势」「Wipey」「生成世」「络图」「镜海桌宠」「插画画廊」「小红书」或「联系方式」。",
      href: "resume.html",
      linkLabel: "先看一页纸简历 ↗",
    };
  }

  /* 首页 15 项作品分类筛选交互 */
  const workFilterBtns = [...document.querySelectorAll(".work-filter-btn[data-filter]")];
  const workItems = [...document.querySelectorAll("[data-work-item]")];
  const projectArchiveWrap = document.querySelector(".project-archive");
  const galleryDivider = document.querySelector("#more-works-heading");
  const galleryGrid = document.querySelector(".project-gallery");
  if (workFilterBtns.length && workItems.length) {
    workFilterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const filter = btn.dataset.filter;
        workFilterBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        workItems.forEach((item) => {
          const tags = (item.dataset.tags || "").split(/\s+/).filter(Boolean);
          const match = filter === "all" || tags.includes(filter);
          item.classList.toggle("is-filtered-out", !match);
        });
        if (projectArchiveWrap) {
          const anyTop = [...projectArchiveWrap.querySelectorAll("[data-work-item]")].some(
            (el) => !el.classList.contains("is-filtered-out"),
          );
          projectArchiveWrap.classList.toggle("is-filtered-out", !anyTop);
        }
        if (galleryGrid && galleryDivider) {
          const anyMore = [...galleryGrid.querySelectorAll("[data-work-item]")].some(
            (el) => !el.classList.contains("is-filtered-out"),
          );
          galleryDivider.classList.toggle("is-filtered-out", !anyMore);
          galleryGrid.classList.toggle("is-filtered-out", !anyMore);
        }
      });
    });
  }

  function appendBubble(content, role) {
    const bubble = document.createElement("div");
    bubble.className = `bubble ${role === "user" ? "user-bubble" : "agent-bubble"}`;
    bubble.textContent = typeof content === "string" ? content : content.text;
    if (typeof content !== "string" && content.href) {
      const link = document.createElement("a");
      link.href = content.href;
      link.textContent = content.linkLabel;
      bubble.append(document.createElement("br"), link);
    }
    messages.appendChild(bubble);
    messages.scrollTop = messages.scrollHeight;
  }

  function askAgent(question) {
    const safeQuestion = question.trim().slice(0, 500);
    if (!safeQuestion) return;
    appendBubble(safeQuestion, "user");
    appendBubble(answerFor(safeQuestion), "agent");
    input.value = "";
  }

  document.querySelectorAll("[data-question]").forEach((button) => {
    button.addEventListener("click", () => askAgent(button.dataset.question));
  });
  document.querySelector("#agent-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    askAgent(input.value);
  });
})();
