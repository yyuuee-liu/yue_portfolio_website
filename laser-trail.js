(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(pointer: fine)");
  if (reducedMotion.matches || !finePointer.matches) return;

  const canvas = document.createElement("canvas");
  canvas.id = "acid-laser-trail";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100vw",
    height: "100vh",
    zIndex: "90",
    pointerEvents: "none",
    display: "block",
  });
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  let width = 1;
  let height = 1;
  let dpr = 1;
  const heroEl = document.querySelector(".os-hero");

  function resize() {
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  /* 仅在“非开屏区域”启用拖尾：首页 Hero 视口内自动关闭，滚动离开开屏及所有二级页自动开启 */
  function isTrailAllowed(clientY) {
    if (!heroEl) return true;
    const rect = heroEl.getBoundingClientRect();
    if (rect.bottom > 48 && clientY < rect.bottom - 12) return false;
    return true;
  }

  const ACID_PALETTE = [
    [92, 238, 234],  // 冰青
    [88, 174, 255],  // 天蓝
    [118, 124, 255], // 极光钴蓝
    [194, 114, 255], // 兰花紫
    [255, 110, 188], // 柔樱粉
  ];

  function sampleAcid(t) {
    const w = ((t % 1) + 1) % 1;
    const s = w * (ACID_PALETTE.length - 1);
    const i = Math.floor(s);
    const f = s - i;
    const a = ACID_PALETTE[i];
    const b = ACID_PALETTE[Math.min(ACID_PALETTE.length - 1, i + 1)];
    return [
      Math.round(a[0] + (b[0] - a[0]) * f),
      Math.round(a[1] + (b[1] - a[1]) * f),
      Math.round(a[2] + (b[2] - a[2]) * f),
    ];
  }

  const points = [];
  const sparks = [];
  let lastX = 0;
  let lastY = 0;
  let hasLast = false;
  let rafId = 0;

  function spawnPoint(x, y) {
    const now = performance.now();
    const dx = hasLast ? x - lastX : 0;
    const dy = hasLast ? y - lastY : 0;
    const dist = Math.hypot(dx, dy);
    if (hasLast && dist < 2.2) return;

    points.push({ x, y, born: now, speed: Math.min(36, dist) });
    if (points.length > 34) points.shift();

    if (dist > 5 && sparks.length < 48) {
      const count = dist > 18 ? 2 : 1;
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const spd = 0.25 + Math.random() * 0.85;
        sparks.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          vx: Math.cos(angle) * spd - dx * 0.03,
          vy: Math.sin(angle) * spd - dy * 0.03,
          size: Math.random() > 0.55 ? 3 : 2,
          born: now,
          life: 320 + Math.random() * 240,
          hueShift: Math.random(),
        });
      }
    }

    lastX = x;
    lastY = y;
    hasLast = true;
    ensureLoop();
  }

  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch") return;
      if (!isTrailAllowed(e.clientY)) {
        hasLast = false;
        return;
      }
      spawnPoint(e.clientX, e.clientY);
    },
    { passive: true },
  );

  window.addEventListener("pointerleave", () => {
    hasLast = false;
  });

  function render(now) {
    ctx.clearRect(0, 0, width, height);
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const maxAge = 420;

    while (points.length && now - points[0].born > maxAge) {
      points.shift();
    }

    /* 1) 柔和酸性镭射流体丝带（外层霓虹柔雾 + 内层高光芯） */
    if (points.length >= 2) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 1; i < points.length; i += 1) {
        const p0 = points[i - 1];
        const p1 = points[i];
        if (Math.hypot(p1.x - p0.x, p1.y - p0.y) > 120) continue;
        const ageRatio = 1 - (now - p1.born) / maxAge;
        if (ageRatio <= 0) continue;
        const progress = i / points.length;
        const [r, g, b] = sampleAcid(progress * 0.85 + now * 0.00045);

        // 外层酸性霓虹光晕
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(ageRatio * (isDark ? 0.34 : 0.24)).toFixed(3)})`;
        ctx.lineWidth = Math.max(2, ageRatio * 14);
        ctx.stroke();

        // 内层晶莹高光线
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.strokeStyle = `rgba(${Math.min(255, r + 48)}, ${Math.min(255, g + 48)}, ${Math.min(255, b + 48)}, ${(ageRatio * (isDark ? 0.68 : 0.52)).toFixed(3)})`;
        ctx.lineWidth = Math.max(1, ageRatio * 3.2);
        ctx.stroke();
      }
      ctx.restore();
    }

    /* 2) 微细酸性像素星屑 */
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const sp = sparks[i];
      const elapsed = now - sp.born;
      if (elapsed >= sp.life) {
        sparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx;
      sp.y += sp.vy;
      const alpha = (1 - elapsed / sp.life) * (isDark ? 0.82 : 0.64);
      const [r, g, b] = sampleAcid(sp.hueShift + now * 0.0004);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
      ctx.fillRect(sp.x - sp.size * 0.5, sp.y - sp.size * 0.5, sp.size, sp.size);
    }

    if (points.length > 0 || sparks.length > 0) {
      rafId = window.requestAnimationFrame(render);
    } else {
      rafId = 0;
    }
  }

  function ensureLoop() {
    if (!rafId) {
      rafId = window.requestAnimationFrame(render);
    }
  }
})();
