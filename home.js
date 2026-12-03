(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarsePointer = window.matchMedia("(pointer: coarse)");
  const hero = document.querySelector(".os-hero");
  const floatingAgent = document.querySelector("#agent-fab");
  const systemClock = document.querySelector("#system-clock");
  let pixelFieldController = null;
  let gameModeActive = false;

  function updateClock() {
    if (!systemClock) return;
    const now = new Date();
    systemClock.textContent = [now.getHours(), now.getMinutes(), now.getSeconds()]
      .map((value) => String(value).padStart(2, "0"))
      .join(":");
  }

  updateClock();
  window.setInterval(updateClock, 1000);

  if (hero && floatingAgent) {
    const fabObserver = new IntersectionObserver(
      ([entry]) => floatingAgent.classList.toggle("visible", entry.intersectionRatio < 0.22),
      { threshold: [0, 0.22, 0.5] },
    );
    fabObserver.observe(hero);
  }

  const pixelField = document.querySelector("#pixel-field");
  const pauseMotion = document.querySelector("#pause-motion");

  if (hero && pixelField && pauseMotion) {
    const fieldContext = pixelField.getContext("2d", { alpha: false });
    let fieldWidth = 1;
    let fieldHeight = 1;
    let fieldDpr = 1;
    let fieldFrame = 0;
    let fieldPhase = 0;
    let fieldLastTime = 0;
    let fieldVisible = true;
    let fieldPaused = false;
    let fieldPausedByMode = false;
    const fieldMouse = { x: -9999, y: -9999, active: false };
    const FIELD_BG = "#e9e9e9";
    const FIELD_FG = "#19191b";
    const FIELD_ACCENT = "#e52879";
    const FIELD_GRAY = "#777779";
    const fieldStep = 8;
    const fieldNoise = (x, y, time) => Math.sin(x * 7.4 + time * 0.55) * 0.14 +
      Math.sin(x * 17 - time * 0.9) * 0.075 +
      Math.cos(x * 11 + y * 10 + time * 0.5) * 0.05;

    function drawPixelField() {
      fieldContext.fillStyle = FIELD_BG;
      fieldContext.fillRect(0, 0, fieldWidth, fieldHeight);
      const columns = Math.ceil(fieldWidth / fieldStep);
      const rows = Math.ceil(fieldHeight / fieldStep);

      for (let row = 0; row < rows; row += 1) {
        const y = row * fieldStep;
        const normalizedY = y / fieldHeight;
        for (let column = 0; column < columns; column += 1) {
          const x = column * fieldStep;
          const normalizedX = x / fieldWidth;
          let field = normalizedY - (0.56 + fieldNoise(normalizedX, normalizedY, fieldPhase));

          if (fieldMouse.active) {
            const distanceSquared = (x - fieldMouse.x) ** 2 + (y - fieldMouse.y) ** 2;
            field -= 0.15 * Math.exp(-distanceSquared / 14500) *
              Math.sin(Math.sqrt(distanceSquared) * 0.045 - fieldPhase * 2);
          }

          const jitter = 0.018 * Math.sin(column * 3.73 + row * 4.12 + fieldPhase) *
            Math.cos(row * 1.39 - column * 0.69);

          if (field + jitter > 0) {
            fieldContext.fillStyle = FIELD_FG;
            fieldContext.fillRect(x, y, fieldStep + 0.2, fieldStep + 0.2);
          } else if (Math.abs(field) < 0.065) {
            const randomBase = Math.sin(column * 127.1 + row * 311.7) * 43758.5453;
            const random = randomBase - Math.floor(randomBase);
            if (random > 0.7) {
              fieldContext.fillStyle = random > 0.91 ? FIELD_ACCENT : FIELD_GRAY;
              fieldContext.fillRect(x + 1, y + 1, fieldStep - 2, fieldStep - 2);
            } else if (random < 0.17) {
              fieldContext.fillStyle = FIELD_GRAY;
              fieldContext.font = "6px monospace";
              fieldContext.fillText(random < 0.08 ? "0" : "1", x + 1, y + 6);
            }
          }
        }
      }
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
      if (!fieldVisible || fieldPaused || fieldPausedByMode || reducedMotion.matches) return;
      if (timestamp - fieldLastTime >= 33) {
        fieldPhase += Math.min((timestamp - fieldLastTime) / 1000, 0.06) * 0.39;
        fieldLastTime = timestamp;
        drawPixelField();
      }
      fieldFrame = requestAnimationFrame(animatePixelField);
    }

    function updatePixelField() {
      cancelAnimationFrame(fieldFrame);
      fieldFrame = 0;
      if (fieldVisible && !fieldPaused && !fieldPausedByMode && !reducedMotion.matches) {
        fieldLastTime = performance.now();
        fieldFrame = requestAnimationFrame(animatePixelField);
      } else {
        drawPixelField();
      }
    }

    hero.addEventListener("pointermove", (event) => {
      if (gameModeActive) return;
      const bounds = hero.getBoundingClientRect();
      fieldMouse.x = event.clientX - bounds.left;
      fieldMouse.y = event.clientY - bounds.top;
      fieldMouse.active = true;
      if (fieldPaused || reducedMotion.matches) drawPixelField();
    });
    hero.addEventListener("pointerleave", () => {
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
      setGameMode(active) {
        fieldPausedByMode = active;
        fieldMouse.active = false;
        updatePixelField();
      },
      getSnapshot() {
        return {
          visible: fieldVisible,
          paused: fieldPaused,
          pausedByMode: fieldPausedByMode,
          phase: fieldPhase,
          mouseActive: fieldMouse.active,
          step: fieldStep,
        };
      },
    };

    resizePixelField();
    updatePixelField();
    window.__YUE_FIELD__ = pixelFieldController;
  }

  const archiveSurface = document.querySelector(".archive-surface");
  const archiveFieldLayer = document.querySelector(".archive-field-layer");
  const archiveField = document.querySelector("#archive-field");

  if (archiveSurface && archiveFieldLayer && archiveField) {
    const archiveContext = archiveField.getContext("2d");
    let archiveWidth = 1;
    let archiveHeight = 1;
    let archiveDpr = 1;
    let archiveFrame = 0;
    let archivePhase = 0;
    let archiveLastTime = 0;
    let archiveVisible = false;
    const archiveStep = 8;

    const archiveNoise = (x, y, time) => Math.sin(x * 7.4 + time * 0.55) * 0.14 +
      Math.sin(x * 17 - time * 0.9) * 0.075 +
      Math.cos(x * 11 + y * 10 + time * 0.5) * 0.05;

    function drawArchiveField() {
      archiveContext.clearRect(0, 0, archiveWidth, archiveHeight);
      const columns = Math.ceil(archiveWidth / archiveStep);
      const rows = Math.ceil(archiveHeight / archiveStep);

      for (let row = 0; row < rows; row += 1) {
        const y = row * archiveStep;
        const normalizedY = y / archiveHeight;
        for (let column = 0; column < columns; column += 1) {
          const x = column * archiveStep;
          const normalizedX = x / archiveWidth;
          const edge = Math.abs(normalizedY -
            (0.52 + archiveNoise(normalizedX, normalizedY, archivePhase) * 0.72));
          if (edge > 0.15) continue;

          const randomBase = Math.sin(column * 127.1 + row * 311.7) * 43758.5453;
          const random = randomBase - Math.floor(randomBase);
          const edgeStrength = 1 - edge / 0.15;
          if (random < 0.925 - edgeStrength * 0.05) continue;

          const size = random > 0.982 ? 4 : 2;
          archiveContext.fillStyle = random > 0.994
            ? "rgba(255,49,155,.12)"
            : random > 0.965
              ? "rgba(236,235,229,.07)"
              : "rgba(236,235,229,.035)";
          archiveContext.fillRect(x + (archiveStep - size) / 2, y + (archiveStep - size) / 2, size, size);
        }
      }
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
      if (timestamp - archiveLastTime >= 50) {
        archivePhase += Math.min((timestamp - archiveLastTime) / 1000, 0.08) * 0.17;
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
    const archiveIntersectionObserver = new IntersectionObserver(([entry]) => {
      archiveVisible = entry.isIntersecting;
      updateArchiveField();
    }, { threshold: 0 });
    archiveIntersectionObserver.observe(archiveSurface);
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

  const pixelTrail = document.querySelector("#pixel-trail");
  const archiveCursorLayer = document.querySelector(".archive-cursor-layer");

  if (archiveSurface && archiveCursorLayer && pixelTrail) {
    const trailContext = pixelTrail.getContext("2d");
    const trailReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const TRAIL_CELL = 4;
    const TRAIL_RADIUS = 17;
    const TRAIL_WHITE = "#e9e9e9";
    const TRAIL_PINK = "#e52879";
    let trailWidth = 1;
    let trailHeight = 1;
    let trailDpr = 1;
    let trailFrame = 0;
    let trailVisible = false;
    let trailActive = false;
    let trailBlocked = false;
    let trailLastFrame = 0;
    let trailVelocity = 0;
    let trailLastMove = 0;
    let trailIdleSince = 0;
    let trailRippleTime = -10000;
    let trailPointer = { x: 0, y: 0 };
    let trailCenter = { x: 0, y: 0 };
    const trailClamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));

    function resizePixelTrail() {
      const bounds = archiveCursorLayer.getBoundingClientRect();
      trailWidth = Math.max(1, bounds.width);
      trailHeight = Math.max(1, bounds.height);
      trailDpr = Math.min(window.devicePixelRatio || 1, 2);
      pixelTrail.width = Math.round(trailWidth * trailDpr);
      pixelTrail.height = Math.round(trailHeight * trailDpr);
      trailContext.setTransform(trailDpr, 0, 0, trailDpr, 0, 0);
      drawPixelTrail(performance.now());
    }

    function drawTrailSquare(x, y, size, color, alpha = 1) {
      trailContext.globalAlpha = alpha;
      trailContext.fillStyle = color;
      trailContext.fillRect(
        Math.round(x / TRAIL_CELL) * TRAIL_CELL,
        Math.round(y / TRAIL_CELL) * TRAIL_CELL,
        size,
        size,
      );
    }

    function drawPixelTrail(timestamp) {
      trailContext.clearRect(0, 0, trailWidth, trailHeight);
      if (!trailActive || trailBlocked) return;
      const idle = trailClamp(1 - trailVelocity / 1.4, 0, 1);
      const slow = trailClamp(1 - trailVelocity / 4, 0, 1);
      const age = Math.max(0, timestamp - trailIdleSince);
      const breathe = trailReducedMotion.matches ? 0 : Math.sin(timestamp * 0.003) * idle * 1.7;
      const centerX = Math.round(trailCenter.x / TRAIL_CELL) * TRAIL_CELL;
      const centerY = Math.round(trailCenter.y / TRAIL_CELL) * TRAIL_CELL;
      const radius = TRAIL_RADIUS + breathe;

      for (let row = -6; row <= 6; row += 1) {
        for (let column = -6; column <= 6; column += 1) {
          const pixelX = column * TRAIL_CELL;
          const pixelY = row * TRAIL_CELL;
          const distance = Math.hypot(pixelX, pixelY);
          if (distance > radius - 3 && distance < radius + 1.8) {
            const highlight = column >= 3 && row <= -2;
            drawTrailSquare(
              centerX + pixelX,
              centerY + pixelY,
              TRAIL_CELL,
              highlight ? TRAIL_PINK : TRAIL_WHITE,
              highlight ? 0.93 : 0.84,
            );
          }
        }
      }

      const blink = !trailReducedMotion.matches && idle > 0.65 &&
        timestamp % 3900 > 3490 && timestamp % 3900 < 3610;
      if (blink) {
        drawTrailSquare(centerX - 8, centerY - 2, 8, TRAIL_WHITE, 0.85);
        drawTrailSquare(centerX + 4, centerY - 2, 8, TRAIL_WHITE, 0.85);
      } else {
        drawTrailSquare(centerX - 8, centerY - 4, TRAIL_CELL, TRAIL_WHITE, 0.92);
        drawTrailSquare(centerX + 4, centerY - 4, TRAIL_CELL, TRAIL_WHITE, 0.92);
      }
      if (slow > 0.7) drawTrailSquare(centerX, centerY + 8, TRAIL_CELL, TRAIL_PINK, 0.7 + 0.2 * idle);

      if (!trailReducedMotion.matches && age > 350 && slow > 0.45) {
        const angle = timestamp * 0.00115;
        const orbit = radius + 11 + Math.sin(timestamp * 0.002) * 2;
        for (let index = 0; index < 3; index += 1) {
          const theta = angle + index * Math.PI * 2 / 3;
          drawTrailSquare(
            centerX + Math.cos(theta) * orbit,
            centerY + Math.sin(theta) * orbit,
            TRAIL_CELL,
            index === 0 ? TRAIL_PINK : TRAIL_WHITE,
            0.55 * slow,
          );
        }
      }

      if (!trailReducedMotion.matches && age > 950 && timestamp - trailRippleTime > 2850) {
        trailRippleTime = timestamp;
      }
      const rippleAge = timestamp - trailRippleTime;
      if (!trailReducedMotion.matches && rippleAge >= 0 && rippleAge < 750 && idle > 0.55) {
        const rippleRadius = radius + 4 + rippleAge * 0.042;
        const rippleAlpha = (1 - rippleAge / 750) * 0.55 * idle;
        for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 12) {
          drawTrailSquare(
            centerX + Math.cos(angle) * rippleRadius,
            centerY + Math.sin(angle) * rippleRadius,
            TRAIL_CELL,
            TRAIL_WHITE,
            rippleAlpha,
          );
        }
      }
      trailContext.globalAlpha = 1;
    }

    function animatePixelTrail(timestamp) {
      trailFrame = 0;
      if (!trailVisible || !trailActive || trailBlocked || trailReducedMotion.matches) return;
      const delta = Math.min(40, Math.max(8, timestamp - trailLastFrame || 16.7));
      trailLastFrame = timestamp;
      const deltaX = trailPointer.x - trailCenter.x;
      const deltaY = trailPointer.y - trailCenter.y;
      const mix = 1 - Math.exp(-delta * 0.019);
      trailCenter.x += deltaX * mix;
      trailCenter.y += deltaY * mix;
      trailVelocity *= Math.exp(-delta * 0.009);
      if (timestamp - trailLastMove > 150) trailVelocity *= 0.92;
      drawPixelTrail(timestamp);
      trailFrame = requestAnimationFrame(animatePixelTrail);
    }

    function startPixelTrail() {
      if (trailVisible && trailActive && !trailBlocked && !trailReducedMotion.matches && !trailFrame) {
        trailLastFrame = performance.now();
        trailFrame = requestAnimationFrame(animatePixelTrail);
      }
    }

    function clearPixelTrail() {
      trailActive = false;
      cancelAnimationFrame(trailFrame);
      trailFrame = 0;
      trailContext.clearRect(0, 0, trailWidth, trailHeight);
    }

    archiveSurface.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      trailBlocked = event.target instanceof Element && Boolean(event.target.closest(
        "a, button, input, textarea, select, [role='button']",
      ));
      if (trailBlocked) {
        clearPixelTrail();
        return;
      }
      const bounds = archiveCursorLayer.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      const timestamp = performance.now();
      if (!trailActive) {
        trailPointer = { x, y };
        trailCenter = { x, y };
        trailActive = true;
        trailLastMove = timestamp;
        trailIdleSince = timestamp;
        trailVelocity = 0;
      } else {
        const delta = Math.max(10, timestamp - trailLastMove);
        const measuredVelocity = Math.hypot(x - trailPointer.x, y - trailPointer.y) / delta * 16.7;
        trailVelocity = trailVelocity * 0.52 + measuredVelocity * 0.48;
        if (measuredVelocity > 1.2) trailIdleSince = timestamp;
        trailPointer = { x, y };
        trailLastMove = timestamp;
      }
      if (trailReducedMotion.matches) drawPixelTrail(timestamp);
      else startPixelTrail();
    });
    archiveSurface.addEventListener("pointerleave", clearPixelTrail);

    const trailResizeObserver = new ResizeObserver(resizePixelTrail);
    trailResizeObserver.observe(archiveCursorLayer);
    const trailIntersectionObserver = new IntersectionObserver(([entry]) => {
      trailVisible = entry.isIntersecting && !document.hidden;
      if (trailVisible) startPixelTrail();
      else clearPixelTrail();
    });
    trailIntersectionObserver.observe(archiveSurface);
    trailReducedMotion.addEventListener("change", () => {
      cancelAnimationFrame(trailFrame);
      trailFrame = 0;
      drawPixelTrail(performance.now());
      startPixelTrail();
    });
    document.addEventListener("visibilitychange", () => {
      const bounds = archiveSurface.getBoundingClientRect();
      trailVisible = !document.hidden && bounds.top < window.innerHeight && bounds.bottom > 0;
      if (!trailVisible) clearPixelTrail();
      else startPixelTrail();
    });

    resizePixelTrail();
    window.__YUE_PIXEL_TRAIL__ = {
      getSnapshot() {
        return {
          visible: trailVisible,
          active: trailActive,
          blocked: trailBlocked,
          velocity: trailVelocity,
          center: { ...trailCenter },
          width: trailWidth,
          height: trailHeight,
        };
      },
    };
  }

  const gameStage = document.querySelector("#game-stage");
  const gameCanvas = document.querySelector("#snake-game");
  const gameOverlay = document.querySelector("#game-overlay");
  const gameMessage = document.querySelector("#game-message");
  const gameHelp = document.querySelector("#game-help");
  const overlayCode = document.querySelector(".overlay-code");
  const gameStart = document.querySelector("#game-start");
  const gamePrimary = document.querySelector("#game-primary");
  const gameToggle = document.querySelector("#game-toggle");
  const gameRestart = document.querySelector("#game-restart");
  const gameStatus = document.querySelector("#game-status");
  const gameCoordinates = document.querySelector("#game-coordinates");
  const playerScoreElement = document.querySelector("#player-score");
  const agentScoreElement = document.querySelector("#agent-score");
  const roundTimeElement = document.querySelector("#round-time");
  const bestScoreElement = document.querySelector("#best-score");
  const difficultyButtons = [...document.querySelectorAll("[data-difficulty]")];
  let gameController = null;

  if (gameStage && gameCanvas) {
    const context = gameCanvas.getContext("2d", { alpha: false });
    const colors = {
      background: "#0b0b0d",
      field: "#111114",
      grid: "#202024",
      star: "#85858d",
      text: "#ecebe5",
      muted: "#85858d",
      accent: "#ff319b",
    };
    const difficultyProfiles = {
      easy: {
        label: "轻松",
        playerInterval: 128,
        agentInterval: 148,
        thinkEvery: 4,
        suboptimalChance: 0.52,
        pursuitWeight: 1.05,
        spaceWeight: 2.45,
      },
      normal: {
        label: "普通",
        playerInterval: 124,
        agentInterval: 132,
        thinkEvery: 2,
        suboptimalChance: 0.26,
        pursuitWeight: 1.55,
        spaceWeight: 2.8,
      },
      challenge: {
        label: "挑战",
        playerInterval: 120,
        agentInterval: 120,
        thinkEvery: 1,
        suboptimalChance: 0.08,
        pursuitWeight: 2.05,
        spaceWeight: 3.1,
      },
    };
    const ROUND_MS = 60000;
    const RESET_FREEZE_MS = 620;
    const directions = {
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 },
    };
    const directionList = Object.values(directions);

    let width = 1;
    let height = 1;
    let pixelRatio = 1;
    let columns = 34;
    let rows = 20;
    let cell = 20;
    let boardX = 0;
    let boardY = 0;
    let boardWidth = 1;
    let boardHeight = 1;
    let stars = [];
    let player = [];
    let agent = [];
    let food = { x: 0, y: 0 };
    let particles = [];
    let playerDirection = { ...directions.right };
    let queuedDirection = { ...directions.right };
    let agentDirection = { ...directions.left };
    let playerScore = 0;
    let agentScore = 0;
    let difficulty = "easy";
    let gameState = "ready";
    let inView = true;
    let frameId = 0;
    let resizeFrame = 0;
    let lastRender = 0;
    let lastPlayerMove = 0;
    let lastAgentMove = 0;
    let agentThinkCounter = 0;
    let roundEndTime = 0;
    let remainingMs = ROUND_MS;
    let resetUntil = 0;
    let feedbackText = "";
    let feedbackUntil = 0;

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    const seeded = (x, y) => {
      const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      return value - Math.floor(value);
    };
    const samePoint = (a, b) => a.x === b.x && a.y === b.y;
    const opposite = (a, b) => a.x + b.x === 0 && a.y + b.y === 0;
    const wrapPoint = (point) => ({
      x: (point.x + columns) % columns,
      y: (point.y + rows) % rows,
    });
    const formatScore = (score) => String(score).padStart(2, "0");

    function readBestScores() {
      try {
        return JSON.parse(window.localStorage.getItem("yue-snake-best-v42") || "{}");
      } catch {
        return {};
      }
    }

    function showBestScore() {
      const best = readBestScores()[difficulty];
      bestScoreElement.textContent = best ? `${formatScore(best.score)} / ${best.margin >= 0 ? "+" : ""}${best.margin}` : "—";
    }

    function saveBestScore() {
      const records = readBestScores();
      const result = { score: playerScore, margin: playerScore - agentScore };
      const previous = records[difficulty];
      if (!previous || result.score > previous.score || (result.score === previous.score && result.margin > previous.margin)) {
        records[difficulty] = result;
        try {
          window.localStorage.setItem("yue-snake-best-v42", JSON.stringify(records));
        } catch {
          return;
        }
      }
      showBestScore();
    }

    function updateHud(now = performance.now()) {
      playerScoreElement.textContent = formatScore(playerScore);
      agentScoreElement.textContent = formatScore(agentScore);
      const head = player[0] || { x: 0, y: 0 };
      gameCoordinates.textContent = `横 ${String(head.x).padStart(2, "0")} / 纵 ${String(head.y).padStart(2, "0")}`;
      const milliseconds = gameState === "playing" ? Math.max(0, roundEndTime - now) : remainingMs;
      roundTimeElement.textContent = String(Math.ceil(milliseconds / 1000)).padStart(2, "0");
    }

    function generateStars() {
      const total = width < 640 ? 24 : 44;
      stars = Array.from({ length: total }, (_, index) => ({
        x: seeded(index + 7, index * 0.41 + 2) * width,
        y: seeded(index * 0.73 + 3, index + 11) * height,
        size: index % 13 === 0 ? 2 : 1,
        phase: seeded(index + 19, index + 31) * Math.PI * 2,
      }));
    }

    function occupied(point) {
      return player.some((segment) => samePoint(segment, point)) ||
        agent.some((segment) => samePoint(segment, point));
    }

    function spawnFood() {
      const maxAttempts = columns * rows;
      for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        const candidate = {
          x: Math.floor(Math.random() * columns),
          y: Math.floor(Math.random() * rows),
        };
        if (!occupied(candidate)) {
          food = candidate;
          return;
        }
      }
      food = { x: Math.floor(columns / 2), y: Math.floor(rows / 2) };
    }

    function resetPositions(keepFood = false) {
      const middleY = Math.floor(rows / 2);
      const playerX = Math.max(5, Math.floor(columns * 0.22));
      const agentX = Math.min(columns - 6, Math.floor(columns * 0.78));
      player = [0, 1, 2, 3].map((offset) => ({ x: playerX - offset, y: middleY + 2 }));
      agent = [0, 1, 2, 3].map((offset) => ({ x: agentX + offset, y: middleY - 2 }));
      playerDirection = { ...directions.right };
      queuedDirection = { ...directions.right };
      agentDirection = { ...directions.left };
      agentThinkCounter = 0;
      if (!keepFood || occupied(food)) spawnFood();
      updateHud();
    }

    function buildBoard() {
      const bounds = gameStage.getBoundingClientRect();
      width = Math.max(1, bounds.width);
      height = Math.max(1, bounds.height);
      const compact = width < 640 || coarsePointer.matches;
      pixelRatio = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2);
      gameCanvas.width = Math.round(width * pixelRatio);
      gameCanvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      columns = compact ? 24 : width > 1050 ? 42 : 36;
      cell = Math.max(8, Math.floor(width / columns));
      rows = clamp(Math.floor(height / cell), compact ? 18 : 19, compact ? 26 : 28);
      cell = Math.floor(Math.min(width / columns, height / rows));
      boardWidth = cell * columns;
      boardHeight = cell * rows;
      boardX = Math.floor((width - boardWidth) / 2);
      boardY = Math.floor((height - boardHeight) / 2);
      generateStars();
      resetPositions();
      render(performance.now());
      startLoop();
    }

    function nextPoint(head, direction) {
      return wrapPoint({ x: head.x + direction.x, y: head.y + direction.y });
    }

    function hitsBody(point, body, ignoreTail = true) {
      const segments = ignoreTail ? body.slice(0, -1) : body;
      return segments.some((segment) => samePoint(segment, point));
    }

    function openSpaceScore(point, ownBody, otherBody) {
      return directionList.reduce((score, direction) => {
        const neighbor = nextPoint(point, direction);
        const blocked = hitsBody(neighbor, ownBody, false) || hitsBody(neighbor, otherBody, false);
        return score + (blocked ? 0 : 1);
      }, 0);
    }

    function torusDistance(point, target) {
      const deltaX = Math.min(Math.abs(point.x - target.x), columns - Math.abs(point.x - target.x));
      const deltaY = Math.min(Math.abs(point.y - target.y), rows - Math.abs(point.y - target.y));
      return deltaX + deltaY;
    }

    function chooseAgentDirection() {
      const profile = difficultyProfiles[difficulty];
      const candidates = directionList
        .filter((direction) => !opposite(direction, agentDirection))
        .map((direction) => {
          const point = nextPoint(agent[0], direction);
          const blocked = hitsBody(point, agent) || hitsBody(point, player, false);
          const score = -torusDistance(point, food) * profile.pursuitWeight +
            openSpaceScore(point, agent, player) * profile.spaceWeight +
            (samePoint(direction, agentDirection) ? 0.6 : 0) +
            (Math.random() - 0.5) * 1.4;
          return { direction, blocked, score };
        })
        .filter((candidate) => !candidate.blocked)
        .sort((a, b) => b.score - a.score);

      if (!candidates.length) return { ...agentDirection };

      agentThinkCounter += 1;
      const currentSafe = candidates.find((candidate) => samePoint(candidate.direction, agentDirection));
      if (currentSafe && agentThinkCounter < profile.thinkEvery) return { ...agentDirection };

      agentThinkCounter = 0;
      let choiceIndex = 0;
      if (candidates.length > 1 && Math.random() < profile.suboptimalChance) {
        choiceIndex = Math.min(candidates.length - 1, Math.random() < 0.72 ? 1 : 2);
      }
      return { ...candidates[choiceIndex].direction };
    }

    function burst(point, color, count = 10) {
      if (reducedMotion.matches) return;
      for (let index = 0; index < count; index += 1) {
        const angle = (Math.PI * 2 * index) / count;
        const speed = 0.35 + (index % 4) * 0.12;
        particles.push({
          x: boardX + (point.x + 0.5) * cell,
          y: boardY + (point.y + 0.5) * cell,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          color,
        });
      }
    }

    function showOverlay(title, help, buttonLabel) {
      gameMessage.textContent = title;
      gameHelp.textContent = help;
      gameStart.textContent = buttonLabel;
      gameOverlay.classList.remove("is-hidden");
    }

    function hideOverlay() {
      gameOverlay.classList.add("is-hidden");
    }

    function announceFeedback(text, now = performance.now()) {
      feedbackText = text;
      feedbackUntil = now + 900;
    }

    function handleCollision(who, now) {
      if (now < resetUntil) return;
      if (who === "player") {
        playerScore = Math.max(0, playerScore - 1);
        announceFeedback("你  -1", now);
        gameStatus.textContent = "碰撞重置 · 你 -1";
      } else if (who === "agent") {
        agentScore = Math.max(0, agentScore - 1);
        announceFeedback("代理  -1", now);
        gameStatus.textContent = "Agent 碰撞 · 对手 -1";
      } else {
        playerScore = Math.max(0, playerScore - 1);
        agentScore = Math.max(0, agentScore - 1);
        announceFeedback("SIGNAL RESET", now);
        gameStatus.textContent = "信号相撞 · 双方重置";
      }
      resetPositions(true);
      resetUntil = now + RESET_FREEZE_MS;
      lastPlayerMove = resetUntil;
      lastAgentMove = resetUntil;
      updateHud(now);
    }

    function collectFood(owner, point, now) {
      if (owner === "player") {
        playerScore += 1;
        burst(point, colors.accent, 12);
        announceFeedback("你  +1", now);
        gameStatus.textContent = "数据采集 · 你 +1";
      } else {
        agentScore += 1;
        burst(point, colors.text, 8);
        announceFeedback("代理  +1", now);
        gameStatus.textContent = "Agent 采集数据";
      }
      spawnFood();
      updateHud(now);
    }

    function movePlayer(now) {
      playerDirection = { ...queuedDirection };
      const next = nextPoint(player[0], playerDirection);
      const selfCrash = hitsBody(next, player);
      const agentCrash = hitsBody(next, agent, false);
      if (selfCrash || agentCrash) {
        const headOn = samePoint(next, agent[0]);
        handleCollision(headOn ? "both" : "player", now);
        return;
      }
      player.unshift(next);
      if (samePoint(next, food)) collectFood("player", next, now);
      else player.pop();
    }

    function moveAgent(now) {
      agentDirection = chooseAgentDirection();
      const next = nextPoint(agent[0], agentDirection);
      const selfCrash = hitsBody(next, agent);
      const playerCrash = hitsBody(next, player, false);
      if (selfCrash || playerCrash) {
        const headOn = samePoint(next, player[0]);
        handleCollision(headOn ? "both" : "agent", now);
        return;
      }
      agent.unshift(next);
      if (samePoint(next, food)) collectFood("agent", next, now);
      else agent.pop();
    }

    function endRound() {
      gameState = "finished";
      remainingMs = 0;
      updateHud();
      saveBestScore();
      gameToggle.disabled = true;
      gameToggle.textContent = "暂停";
      gamePrimary.textContent = "再来一局";
      overlayCode.textContent = `本局结束 · ${difficultyProfiles[difficulty].label}难度`;
      if (playerScore > agentScore) {
        gameStatus.textContent = "回合结束 · 你获胜";
        showOverlay("你赢了这一局", `最终比分 ${playerScore} : ${agentScore}。本地最佳成绩已更新。`, "再来一局");
      } else if (playerScore < agentScore) {
        gameStatus.textContent = "回合结束 · Agent 获胜";
        showOverlay("Agent 领先", `最终比分 ${playerScore} : ${agentScore}。轻松模式会降低它的决策频率。`, "快速重开");
      } else {
        gameStatus.textContent = "回合结束 · 平局";
        showOverlay("平局", `双方各得 ${playerScore} 分。再试一次，或继续浏览作品。`, "再来一局");
      }
      render(performance.now());
    }

    function drawDataField(time) {
      context.fillStyle = colors.background;
      context.fillRect(0, 0, width, height);
      context.fillStyle = colors.field;
      context.fillRect(boardX, boardY, boardWidth, boardHeight);
      context.strokeStyle = colors.grid;
      context.lineWidth = 1;
      for (let x = boardX; x <= boardX + boardWidth; x += cell * 4) {
        context.beginPath(); context.moveTo(x + 0.5, boardY); context.lineTo(x + 0.5, boardY + boardHeight); context.stroke();
      }
      for (let y = boardY; y <= boardY + boardHeight; y += cell * 4) {
        context.beginPath(); context.moveTo(boardX, y + 0.5); context.lineTo(boardX + boardWidth, y + 0.5); context.stroke();
      }
      for (const star of stars) {
        context.globalAlpha = reducedMotion.matches ? 0.24 : 0.16 + 0.1 * Math.sin(time * 0.001 + star.phase);
        context.fillStyle = colors.star;
        context.fillRect(Math.round(star.x), Math.round(star.y), star.size, star.size);
      }
      context.globalAlpha = 1;
    }

    function drawFood(time) {
      const x = boardX + food.x * cell;
      const y = boardY + food.y * cell;
      const inset = Math.max(2, Math.floor(cell * 0.25));
      const pulse = reducedMotion.matches ? 0 : Math.floor(time / 250) % 2;
      context.fillStyle = colors.accent;
      context.fillRect(x + inset, y + inset, cell - inset * 2, cell - inset * 2);
      if (pulse) {
        context.strokeStyle = colors.accent;
        context.strokeRect(x + 1.5, y + 1.5, cell - 3, cell - 3);
      }
      context.fillStyle = colors.background;
      const core = Math.max(2, Math.floor(cell * 0.17));
      context.fillRect(x + Math.floor((cell - core) / 2), y + Math.floor((cell - core) / 2), core, core);
    }

    function drawSnake(body, color, isAgent) {
      body.forEach((segment, index) => {
        const x = boardX + segment.x * cell;
        const y = boardY + segment.y * cell;
        const gap = Math.max(1, Math.floor(cell * 0.14));
        context.globalAlpha = Math.max(0.34, 1 - index / Math.max(9, body.length * 1.25));
        context.fillStyle = color;
        context.fillRect(x + gap, y + gap, cell - gap * 2, cell - gap * 2);
        if (isAgent && index > 0 && index % 2 === 1) {
          context.fillStyle = colors.field;
          const cut = Math.max(2, Math.floor(cell * 0.2));
          context.fillRect(x + cell - gap - cut, y + gap, cut, cut);
        }
        if (index === 0) {
          const pixel = Math.max(2, Math.floor(cell * 0.16));
          context.globalAlpha = 1;
          context.fillStyle = colors.background;
          if (isAgent) {
            context.fillRect(x + cell * 0.25, y + cell * 0.3, pixel, pixel);
            context.fillRect(x + cell * 0.62, y + cell * 0.3, pixel, pixel);
            context.fillStyle = colors.accent;
            context.fillRect(x + cell * 0.4, y + cell * 0.65, Math.max(3, cell * 0.22), Math.max(2, cell * 0.09));
          } else {
            const eyeX = playerDirection.x > 0 ? .66 : playerDirection.x < 0 ? .25 : .35;
            const eyeY = playerDirection.y > 0 ? .66 : playerDirection.y < 0 ? .25 : .35;
            context.fillRect(x + cell * eyeX, y + cell * eyeY, pixel, pixel);
          }
        }
      });
      context.globalAlpha = 1;
    }

    function drawParticles() {
      particles.forEach((particle) => {
        context.globalAlpha = particle.life;
        context.fillStyle = particle.color;
        context.fillRect(Math.round(particle.x), Math.round(particle.y), 3, 3);
      });
      context.globalAlpha = 1;
    }

    function drawFeedback(time) {
      if (!feedbackText || time > feedbackUntil) return;
      context.globalAlpha = Math.min(1, (feedbackUntil - time) / 300);
      context.fillStyle = colors.text;
      context.font = `600 12px ${getComputedStyle(document.documentElement).getPropertyValue("--font-mono")}`;
      context.textAlign = "center";
      context.fillText(feedbackText, width / 2, boardY + 28);
      context.globalAlpha = 1;
    }

    function updateParticles() {
      particles.forEach((particle) => {
        particle.x += particle.vx * 4;
        particle.y += particle.vy * 4;
        particle.life -= 0.055;
      });
      particles = particles.filter((particle) => particle.life > 0);
    }

    function render(time) {
      drawDataField(time);
      drawFood(time);
      drawSnake(player, colors.accent, false);
      drawSnake(agent, colors.text, true);
      drawParticles();
      drawFeedback(time);
    }

    function shouldLoop() {
      if (!gameModeActive || !inView || document.hidden) return false;
      if (gameState === "playing") return true;
      if (particles.length) return true;
      return gameState === "ready" && !reducedMotion.matches;
    }

    function gameLoop(time) {
      frameId = 0;
      if (!shouldLoop()) return;
      const profile = difficultyProfiles[difficulty];

      if (gameState === "playing") {
        remainingMs = Math.max(0, roundEndTime - time);
        if (remainingMs <= 0) {
          endRound();
        } else if (time >= resetUntil) {
          if (time - lastPlayerMove >= profile.playerInterval) {
            lastPlayerMove = time;
            movePlayer(time);
          }
          if (time - lastAgentMove >= profile.agentInterval && time >= resetUntil) {
            lastAgentMove = time;
            moveAgent(time);
          }
        }
        updateHud(time);
      }

      const renderInterval = reducedMotion.matches ? 80 : 32;
      if (time - lastRender >= renderInterval) {
        lastRender = time;
        updateParticles();
        render(time);
      }
      if (shouldLoop()) frameId = requestAnimationFrame(gameLoop);
    }

    function startLoop() {
      if (!shouldLoop() || frameId) return;
      frameId = requestAnimationFrame(gameLoop);
    }

    function stopLoop() {
      if (!frameId) return;
      cancelAnimationFrame(frameId);
      frameId = 0;
    }

    function beginRound(resetScores = true) {
      if (resetScores) {
        playerScore = 0;
        agentScore = 0;
        remainingMs = ROUND_MS;
        resetPositions();
      }
      const now = performance.now();
      gameState = "playing";
      roundEndTime = now + remainingMs;
      lastPlayerMove = now;
      lastAgentMove = now;
      resetUntil = 0;
      gameToggle.disabled = false;
      gameToggle.textContent = "暂停";
      gamePrimary.textContent = "进行中";
      gamePrimary.disabled = true;
      overlayCode.textContent = `YUE_AGENT · ${difficultyProfiles[difficulty].label}难度`;
      gameStatus.textContent = `对局进行中 · ${difficultyProfiles[difficulty].label}`;
      hideOverlay();
      gameCanvas.focus({ preventScroll: true });
      updateHud(now);
      startLoop();
    }

    function pauseGame(message = "已暂停") {
      if (gameState !== "playing") return;
      remainingMs = Math.max(0, roundEndTime - performance.now());
      gameState = "paused";
      gameStatus.textContent = message;
      gameToggle.textContent = "继续";
      gamePrimary.textContent = "继续";
      gamePrimary.disabled = false;
      overlayCode.textContent = `暂停中 · ${difficultyProfiles[difficulty].label}难度`;
      showOverlay("对局已暂停", "当前比分和剩余时间已保留。", "继续");
      render(performance.now());
      stopLoop();
    }

    function resumeGame() {
      if (gameState !== "paused") return;
      beginRound(false);
    }

    function primaryAction() {
      if (gameState === "paused") resumeGame();
      else beginRound(true);
    }

    function toggleGame() {
      if (gameState === "playing") pauseGame();
      else if (gameState === "paused") resumeGame();
    }

    function restartGame() {
      beginRound(true);
      gameStatus.textContent = `已重开 · ${difficultyProfiles[difficulty].label}`;
    }

    function setDifficulty(nextDifficulty) {
      if (!difficultyProfiles[nextDifficulty] || nextDifficulty === difficulty) return;
      difficulty = nextDifficulty;
      gameState = "ready";
      playerScore = 0;
      agentScore = 0;
      remainingMs = ROUND_MS;
      resetPositions();
      stopLoop();
      difficultyButtons.forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.difficulty === difficulty));
      });
      gameToggle.disabled = true;
      gameToggle.textContent = "暂停";
      gamePrimary.disabled = false;
      gamePrimary.textContent = "开始";
      overlayCode.textContent = `YUE_AGENT · ${difficultyProfiles[difficulty].label}难度`;
      gameStatus.textContent = `准备就绪 · ${difficultyProfiles[difficulty].label}`;
      showOverlay("抢点，别撞墙", "吃到粉色方块加 1 分；撞到身体扣 1 分，然后继续。", "开始对局");
      showBestScore();
      render(performance.now());
      startLoop();
    }

    function setPlayerDirection(direction) {
      if (opposite(direction, playerDirection)) return;
      queuedDirection = { ...direction };
      if (gameState === "ready" || gameState === "finished") beginRound(true);
      else if (gameState === "paused") resumeGame();
    }

    const keyDirections = {
      ArrowUp: directions.up, w: directions.up, W: directions.up,
      ArrowDown: directions.down, s: directions.down, S: directions.down,
      ArrowLeft: directions.left, a: directions.left, A: directions.left,
      ArrowRight: directions.right, d: directions.right, D: directions.right,
    };

    window.addEventListener("keydown", (event) => {
      if (event.target instanceof HTMLInputElement) return;
      const direction = keyDirections[event.key];
      if (direction && inView && gameModeActive) {
        event.preventDefault();
        setPlayerDirection(direction);
      } else if ((event.key === "Enter" || event.key === " ") && document.activeElement === gameCanvas) {
        event.preventDefault();
        toggleGame();
      }
    });

    document.querySelectorAll("[data-direction]").forEach((button) => {
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        setPlayerDirection(directions[button.dataset.direction]);
      });
    });
    difficultyButtons.forEach((button) => {
      button.addEventListener("click", () => setDifficulty(button.dataset.difficulty));
    });
    gameStart.addEventListener("click", primaryAction);
    gamePrimary.addEventListener("click", primaryAction);
    gameToggle.addEventListener("click", toggleGame);
    gameRestart.addEventListener("click", restartGame);
    gameCanvas.addEventListener("pointerdown", () => gameCanvas.focus({ preventScroll: true }));

    const gameObserver = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) {
          render(performance.now());
          startLoop();
        } else {
          stopLoop();
        }
      },
      { rootMargin: "80px 0px", threshold: 0 },
    );
    gameObserver.observe(gameStage);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopLoop();
      else startLoop();
    });
    reducedMotion.addEventListener("change", () => {
      render(performance.now());
      if (reducedMotion.matches && gameState !== "playing") stopLoop();
      else startLoop();
    });
    const resizeObserver = new ResizeObserver(() => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(buildBoard);
    });
    resizeObserver.observe(gameStage);

    gameController = {
      pauseForAgent() {
        if (gameState === "playing") pauseGame("Ask Yue 已打开 · 对局暂停");
      },
      setModeActive(active) {
        if (!active) {
          if (gameState === "playing") pauseGame("已退出游戏 · 对局暂停");
          stopLoop();
          return;
        }
        render(performance.now());
        startLoop();
      },
      getState() {
        return gameState;
      },
    };
    window.__YUE_GAME__ = {
      getSnapshot() {
        return {
          state: gameState,
          modeActive: gameModeActive,
          difficulty,
          columns,
          rows,
          playerScore,
          agentScore,
          remainingSeconds: Math.ceil(remainingMs / 1000),
          playerHead: { ...player[0] },
          agentHead: { ...agent[0] },
          playerDirection: { ...playerDirection },
          player: player.map((segment) => ({ ...segment })),
          agent: agent.map((segment) => ({ ...segment })),
          food: { ...food },
        };
      },
    };

    gameToggle.disabled = true;
    showBestScore();
    buildBoard();
  }

  const gameModePanel = document.querySelector("#game-mode");
  const enterGame = document.querySelector("#enter-game");
  const exitGame = document.querySelector("#exit-game");

  function setSiteGameMode(active) {
    if (!hero || !gameModePanel) return;
    gameModeActive = active;
    hero.classList.toggle("is-game-mode", active);
    document.body.classList.toggle("game-mode-active", active);
    gameModePanel.setAttribute("aria-hidden", String(!active));
    enterGame?.setAttribute("aria-expanded", String(active));
    pixelFieldController?.setGameMode(active);
    gameController?.setModeActive(active);
    window.requestAnimationFrame(() => {
      if (active) gameStart?.focus({ preventScroll: true });
      else enterGame?.focus({ preventScroll: true });
    });
  }

  enterGame?.addEventListener("click", () => setSiteGameMode(true));
  exitGame?.addEventListener("click", () => setSiteGameMode(false));
  setSiteGameMode(false);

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
    gameController?.pauseForAgent();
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

  ["agent-nav", "field-agent", "hero-agent", "contact-agent", "agent-fab"].forEach((id) => {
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
    if (/游戏|snake|贪吃蛇|duel/i.test(question)) {
      return {
        text: "这是 YUE_OS 里的 60 秒像素贪吃蛇。方向键、WASD 或屏幕方向键都能玩；撞了只扣 1 分，不至于一失手就被请出场。",
      };
    }
    if (/抚弦|古琴|减字|装置/i.test(question)) {
      return {
        text: "《抚弦成字》（2026）是当前作品集中已开放详情的生成交互装置案例，围绕古琴减字谱、演奏动作与实时视觉展开。",
        href: "case.html#project",
        linkLabel: "看看这个项目 ↗",
      };
    }
    if (/联系|邮箱|邮件|contact/i.test(question)) {
      return {
        text: "可以通过邮箱 yue1586315796@gmail.com 联系 Yue。",
        href: "mailto:yue1586315796@gmail.com",
        linkLabel: "写封邮件 ↗",
      };
    }
    if (/教育|清华|学校|学历/i.test(question)) {
      return {
        text: "Yue 于 2022.09—2026.06 在清华大学美术学院信息艺术设计专业完成本科，2026.09 起在同院系攻读专业硕士。",
      };
    }
    if (/技能|技术|工具|开发/i.test(question)) {
      return {
        text: "她做产品与用户研究，也做生成式 AI 工作流、交互原型和创意技术。现有经历涉及 ComfyUI、JavaScript、Python、Unity、TouchDesigner、Blender、Arduino、ESP32、Figma 和 FairyGUI。",
      };
    }
    if (/生成世|aigue|吵架|黑胶|唱片|语音实时|comfyui/i.test(question)) {
      return {
        text: "这些项目已有可核实的文字记录，但本轮还没有导入对应视觉素材，因此不会包装成完整案例。可以在项目档案里查看现有范围。",
        href: "projects.html#text-title",
        linkLabel: "查看文字项目记录",
      };
    }
    if (/nava|poly|络图|佛手印|镜海|specular/i.test(question)) {
      return {
        text: "NAVA 与 PolyAI 目前只有经历摘要；络图、佛手印、镜海桌宠和 SpecularDeep 的资料仍不足以构成独立案例。项目档案已如实标注这些状态。",
        href: "projects.html#partial-title",
        linkLabel: "查看资料状态",
      };
    }
    if (/ai|产品|项目|经历/i.test(question)) {
      return {
        text: "当前已开放《抚弦成字》完整案例；生成世、AIgue、马丁·黑胶的唱片店、语音实时交互生成模型等项目先以可核实文字呈现。",
        href: "projects.html",
        linkLabel: "进入项目档案",
      };
    }
    return {
      text: "这题暂时超出我的本地知识范围。可以换个方向，问问项目、教育、技能、像素贪吃蛇、抚弦成字或联系方式。",
    };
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
