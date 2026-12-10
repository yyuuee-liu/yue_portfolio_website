(() => {
  "use strict";

  document.documentElement.classList.add("js");
  function syncSecondaryTheme(mode) {
    const isDark = mode === "dark";
    if (isDark) {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    const tBtn = document.querySelector(".content-theme-btn");
    if (tBtn) {
      tBtn.setAttribute("aria-pressed", String(isDark));
      tBtn.innerHTML = isDark ? "☀️ DAY <span>天幕</span>" : "🌙 NIGHT <span>极光</span>";
    }
    try {
      localStorage.setItem("yue_theme", isDark ? "dark" : "light");
    } catch (_) {}
  }
  try {
    syncSecondaryTheme(localStorage.getItem("yue_theme") === "light" ? "light" : "dark");
  } catch (_) {
    syncSecondaryTheme("dark");
  }
  const secondaryThemeBtn = document.querySelector(".content-theme-btn");
  if (secondaryThemeBtn) {
    secondaryThemeBtn.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      syncSecondaryTheme(next);
    });
  }

  /* 自动为所有二级页面（案例页、档案页）加载酸性镭射鼠标拖尾 */
  if (!document.querySelector('script[src*="laser-trail.js"]')) {
    const trailScript = document.createElement("script");
    trailScript.src = "laser-trail.js?v=20261208z";
    trailScript.defer = true;
    document.body.appendChild(trailScript);
  }
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const revealItems = [...document.querySelectorAll("[data-reveal]")];

  if (reducedMotion.matches || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8%", threshold: 0.08 },
    );

    revealItems.forEach((item) => observer.observe(item));
  }

  /* 全站案例与档案页图片点击放大灯箱 */
  const zoomableImages = [...document.querySelectorAll(".media-frame img, .record-card-thumb img, .archive-visual-media img")];
  if (zoomableImages.length) {
    const backdrop = document.createElement("div");
    backdrop.className = "lightbox-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", "高清图片预览");
    backdrop.hidden = true;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "lightbox-close";
    closeBtn.setAttribute("aria-label", "关闭放大预览");
    closeBtn.textContent = "×";

    const fullImg = document.createElement("img");
    fullImg.alt = "";

    const captionEl = document.createElement("p");
    captionEl.className = "lightbox-caption";

    backdrop.append(closeBtn, fullImg, captionEl);
    document.body.appendChild(backdrop);

    let lastFocused = null;

    function openLightbox(img) {
      lastFocused = document.activeElement;
      fullImg.src = img.currentSrc || img.src;
      fullImg.alt = img.alt || "";
      const fig = img.closest("figure");
      const figcap = fig?.querySelector("figcaption")?.textContent?.trim() || img.alt || "";
      captionEl.textContent = figcap;
      captionEl.hidden = !figcap;
      backdrop.hidden = false;
      requestAnimationFrame(() => backdrop.classList.add("is-open"));
      document.body.style.overflow = "hidden";
      closeBtn.focus();
    }

    function closeLightbox() {
      if (!backdrop.classList.contains("is-open")) return;
      backdrop.classList.remove("is-open");
      document.body.style.overflow = "";
      window.setTimeout(() => {
        backdrop.hidden = true;
        if (lastFocused instanceof HTMLElement) lastFocused.focus();
      }, reducedMotion.matches ? 0 : 180);
    }

    zoomableImages.forEach((img) => {
      img.setAttribute("tabindex", "0");
      img.addEventListener("click", () => openLightbox(img));
      img.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(img);
        }
      });
    });

    closeBtn.addEventListener("click", closeLightbox);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop || e.target === fullImg) closeLightbox();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeLightbox();
    });
  }

  /* 项目档案页分类筛选 */
  const filterButtons = [...document.querySelectorAll(".filter-btn[data-filter]")];
  const filterItems = [...document.querySelectorAll("[data-tags]")];
  const filterGroups = [...document.querySelectorAll(".record-group")];
  if (filterButtons.length && filterItems.length) {
    function applyFilter(cat) {
      filterButtons.forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.filter === cat));
      });
      filterItems.forEach((item) => {
        const tags = (item.dataset.tags || "").split(/\s+/).filter(Boolean);
        const match = cat === "all" || tags.includes(cat);
        item.classList.toggle("is-filtered-out", !match);
      });
      filterGroups.forEach((group) => {
        const visibleCount = group.querySelectorAll("[data-tags]:not(.is-filtered-out)").length;
        group.classList.toggle("is-filtered-out", visibleCount === 0);
      });
    }
    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => applyFilter(btn.dataset.filter));
    });
  }
})();
