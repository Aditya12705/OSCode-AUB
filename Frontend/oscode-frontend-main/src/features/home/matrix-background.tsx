"use client";

import { useEffect, useRef } from "react";
import { theme } from "@/lib/tokens";

/**
 * Interactive ASCII matrix logo background, ported from logo.html.
 * Sits behind the landing page UI; pointer/touch events are global so the
 * overlaid content stays interactive.
 */
function withAlpha(hex: string, alpha: number) {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

export function MatrixBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const maskCanvas = document.createElement("canvas");
    const maskCtx = maskCanvas.getContext("2d", { willReadFrequently: true });
    if (!maskCtx) return;
    const mctx = maskCtx;

    const CHARS =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*+=-<>[]{}()/\\|";
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    const FONT_SIZE = isMobile ? 9 : 13;
    const HOVER_RADIUS = 55;
    const PUSH_STRENGTH = 10;

    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let logoGrid = new Uint8Array(0);
    let streams: Array<{ y: number; baseSpeed: number; trail: number }> = [];
    const ripples: Array<{
      x: number;
      y: number;
      radius: number;
      maxRadius: number;
      speed: number;
    }> = [];

    const pointer = {
      targetX: -9999,
      targetY: -9999,
      x: -9999,
      y: -9999,
      targetActive: 0,
      active: 0,
    };

    const randomChar = () =>
      CHARS[Math.floor(Math.random() * CHARS.length)];

    function buildLogoMask() {
      maskCanvas.width = width;
      maskCanvas.height = height;
      mctx.clearRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;
      const R = Math.min(width, height) * 0.38;

      mctx.fillStyle = theme.text;
      mctx.beginPath();
      mctx.arc(cx, cy, R, 0, Math.PI * 2);
      mctx.fill();

      mctx.globalCompositeOperation = "destination-out";
      mctx.beginPath();
      mctx.arc(cx, cy, R * 0.8, 0, Math.PI * 2);
      mctx.fill();

      mctx.globalCompositeOperation = "source-over";
      mctx.fillStyle = theme.text;
      mctx.beginPath();
      mctx.moveTo(cx - R * 0.28, cy + R * 0.82);
      mctx.lineTo(cx - R * 0.11, cy + R * 0.31);
      mctx.bezierCurveTo(
        cx - R * 0.34,
        cy + R * 0.2,
        cx - R * 0.34,
        cy - R * 0.24,
        cx - R * 0.04,
        cy - R * 0.52,
      );
      mctx.bezierCurveTo(
        cx - R * 0.06,
        cy - R * 0.26,
        cx + R * 0.16,
        cy - R * 0.18,
        cx + R * 0.24,
        cy - R * 0.08,
      );
      mctx.bezierCurveTo(
        cx + R * 0.34,
        cy + R * 0.08,
        cx + R * 0.26,
        cy + R * 0.26,
        cx + R * 0.11,
        cy + R * 0.31,
      );
      mctx.lineTo(cx + R * 0.28, cy + R * 0.82);
      mctx.closePath();
      mctx.fill();

      const data = mctx.getImageData(0, 0, width, height).data;
      cols = Math.ceil(width / FONT_SIZE);
      rows = Math.ceil(height / FONT_SIZE);
      logoGrid = new Uint8Array(cols * rows);
      for (let r = 0; r < rows; r += 1) {
        const py = Math.min(height - 1, Math.floor(r * FONT_SIZE + FONT_SIZE / 2));
        for (let c = 0; c < cols; c += 1) {
          const px = Math.min(width - 1, Math.floor(c * FONT_SIZE + FONT_SIZE / 2));
          const alpha = data[(py * width + px) * 4 + 3];
          logoGrid[r * cols + c] = alpha > 128 ? 1 : 0;
        }
      }
    }

    function initStreams() {
      streams = [];
      for (let c = 0; c < cols; c += 1) {
        streams.push({
          y: Math.random() * rows,
          baseSpeed: 0.14 + Math.random() * 0.22,
          trail: 14 + Math.floor(Math.random() * 18),
        });
      }
    }

    function resize() {
      width = canvas!.width = window.innerWidth;
      height = canvas!.height = window.innerHeight;
      buildLogoMask();
      initStreams();
    }

    function setPointer(x: number, y: number) {
      if (pointer.active < 0.05) {
        pointer.x = x;
        pointer.y = y;
      }
      pointer.targetX = x;
      pointer.targetY = y;
      pointer.targetActive = 1;
    }

    function spawnRipple(x: number, y: number) {
      ripples.push({
        x,
        y,
        radius: 0,
        maxRadius: Math.max(width, height) * 0.55,
        speed: 9,
      });
    }

    const onPointerMove = (e: PointerEvent) => setPointer(e.clientX, e.clientY);
    const onPointerDown = (e: PointerEvent) => {
      setPointer(e.clientX, e.clientY);
      spawnRipple(e.clientX, e.clientY);
    };
    const onPointerLeave = () => {
      pointer.targetActive = 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) setPointer(t.clientX, t.clientY);
    };
    const onTouchEnd = () => {
      pointer.targetActive = 0;
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let lastTime = 0;
    let lastDraw = 0;
    let frame = 0;
    let startedAt = 0;

    function animate(timestamp: number) {
      if (!startedAt) startedAt = timestamp;
      if (!prefersReduced && lastDraw && timestamp - lastDraw < 28) {
        frame = requestAnimationFrame(animate);
        return;
      }
      lastDraw = timestamp;
      const assemble = prefersReduced
        ? 1
        : Math.min(1, (timestamp - startedAt) / 1500);
      const dt = Math.min((timestamp - lastTime) / 16.67, 2) || 1;
      lastTime = timestamp;

      const ease = 1 - Math.pow(0.82, dt);
      pointer.x += (pointer.targetX - pointer.x) * ease;
      pointer.y += (pointer.targetY - pointer.y) * ease;
      pointer.active += (pointer.targetActive - pointer.active) * ease;

      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        ripples[i].radius += ripples[i].speed * dt;
        if (ripples[i].radius > ripples[i].maxRadius) ripples.splice(i, 1);
      }

      ctx!.fillStyle = theme.background;
      ctx!.fillRect(0, 0, width, height);
      ctx!.font = `bold ${FONT_SIZE}px "Courier New", monospace`;
      ctx!.textAlign = "center";
      ctx!.textBaseline = "middle";

      const hasHover = pointer.active > 0.01;
      const hasRipples = ripples.length > 0;

      for (let c = 0; c < cols; c += 1) {
        const stream = streams[c];
        const baseX = c * FONT_SIZE + FONT_SIZE / 2;

        let colBoost = 1;
        if (hasHover) {
          const colDist = Math.abs(baseX - pointer.x);
          if (colDist < HOVER_RADIUS) {
            colBoost += (1 - colDist / HOVER_RADIUS) * 1.6 * pointer.active;
          }
        }

        for (let r = 0; r < rows; r += 1) {
          const inLogo = logoGrid[r * cols + c] === 1;
          const baseY = r * FONT_SIZE + FONT_SIZE / 2;

          if (inLogo) {
            const cellDelay =
              ((((c + 2) * 73 + (r + 3) * 137) % 100) / 100) * 0.55;
            if (assemble <= cellDelay) continue;
          } else if (assemble < 0.18) {
            continue;
          }

          let dist = stream.y - r;
          if (dist < 0) dist += rows;

          const inTrail = dist >= 0 && dist < stream.trail;
          const wave = inTrail ? 1 - dist / stream.trail : 0;

          let offsetX = 0;
          let offsetY = 0;
          let hoverEnergy = 0;

          if (hasHover) {
            const dx = baseX - pointer.x;
            const dy = baseY - pointer.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < HOVER_RADIUS * HOVER_RADIUS) {
              const d = Math.sqrt(dSq) || 1;
              const falloff = (1 - d / HOVER_RADIUS) * pointer.active;
              hoverEnergy = falloff * falloff;
              const push = hoverEnergy * PUSH_STRENGTH;
              offsetX += (dx / d) * push;
              offsetY += (dy / d) * push;
            }
          }

          let rippleEnergy = 0;
          if (hasRipples) {
            for (let ri = 0; ri < ripples.length; ri += 1) {
              const rp = ripples[ri];
              const rdx = baseX - rp.x;
              const rdy = baseY - rp.y;
              const rd = Math.sqrt(rdx * rdx + rdy * rdy) || 1;
              const band = Math.abs(rd - rp.radius);
              if (band < 48) {
                const life = 1 - rp.radius / rp.maxRadius;
                const force = (1 - band / 48) * life;
                rippleEnergy = Math.max(rippleEnergy, force);
                offsetX += (rdx / rd) * force * 16;
                offsetY += (rdy / rd) * force * 16;
              }
            }
          }

          const energy = Math.min(1, hoverEnergy + rippleEnergy);
          if (!inLogo && !inTrail && energy < 0.05) continue;

          const ch = randomChar();
          const drawX = baseX + offsetX;
          const drawY = baseY + offsetY;
          
          if (inLogo) {
            if (energy > 0.35 || (dist >= 0 && dist < 1.5)) {
              ctx!.fillStyle = withAlpha(theme.text, 0.95);
            } else if (inTrail) {
              const alpha = Math.min(1, 0.72 + wave * 0.28 + energy * 0.3);
              ctx!.fillStyle = withAlpha(theme.accent, alpha);
            } else {
              const alpha = Math.min(1, 0.98 + energy * 0.3);
              ctx!.fillStyle = withAlpha(theme.accent, alpha);
            }
            ctx!.fillText(ch, drawX, drawY);
          } else {
            if (energy > 0.05) {
              const alpha = Math.min(0.95, wave * 0.24 + energy * 0.75);
              ctx!.fillStyle = withAlpha(theme.accent, alpha);
            } else {
              ctx!.fillStyle = withAlpha(theme.accent, wave * 0.38);
            }
            ctx!.fillText(ch, drawX, drawY);
          }
        }

        stream.y += stream.baseSpeed * colBoost * dt;
        if (stream.y >= rows) stream.y -= rows;
      }

      if (prefersReduced) {
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(animate);
    }

    function syncRunning() {
      const shouldRun =
        !prefersReduced &&
        !document.hidden &&
        window.scrollY < window.innerHeight * 1.04;
      if (shouldRun) {
        if (!frame) {
          lastTime = 0;
          frame = requestAnimationFrame(animate);
        }
      } else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    }

    function onResizeRunning() {
      resize();
      syncRunning();
    }

    let scrollTimer = 0;
    function onScroll() {
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(syncRunning, 140);
    }

    window.addEventListener("resize", onResizeRunning);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", syncRunning);
    resize();
    if (prefersReduced) {
      frame = requestAnimationFrame(animate);
    } else {
      syncRunning();
    }

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(scrollTimer);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("resize", onResizeRunning);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", syncRunning);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="matrix-canvas"
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        display: "block",
        pointerEvents: "none",
        zIndex: 0,
      }}
    />
  );
}
