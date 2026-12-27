"use client";

import { useEffect, useRef } from "react";
import { theme } from "@/lib/tokens";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  char?: string;
  phase: number;
};

type Pulse = { x: number; y: number; age: number };

function withAlpha(hex: string, alpha: number) {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

const COLORS = [theme.accent, theme.text, theme.accent, theme.accent];
const CHARS = ["{", "}", "<", ">", "/", ";", "+", "*", "0", "1"];

/**
 * Playful interactive canvas for inner pages. Nodes drift in the accent
 * colours, connect into a soft constellation and react to the pointer. The
 * palette stays translucent so content remains easy to read.
 */
export function InteractiveBackground({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    const canvas: HTMLCanvasElement = canvasEl;
    const rawCtx = canvas.getContext("2d");
    if (!rawCtx) return;
    const ctx: CanvasRenderingContext2D = rawCtx;

    let raf = 0;
    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    const pulses: Pulse[] = [];
    let onScreen = true;
    let lastTime = 0;
    const pointer = { x: -9999, y: -9999, active: 0 };
    const host = canvas.parentElement;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.max(28, Math.min(64, Math.floor((width * height) / 24000)));
      particles = Array.from({ length: count }, (_, index) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        radius: 1.4 + Math.random() * 2.1,
        color: COLORS[index % COLORS.length],
        char: index % 3 === 0 ? CHARS[index % CHARS.length] : undefined,
        phase: Math.random() * Math.PI * 2,
      }));
    }

    function draw(now: number) {
      const delta = Math.min(32, now - lastTime || 16) / 16;
      lastTime = now;
      ctx.clearRect(0, 0, width, height);
      pointer.active *= 0.94;

      if (pointer.active > 0.02) {
        const halo = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          260,
        );
        halo.addColorStop(0, withAlpha(theme.accent, 0.11 * pointer.active));
        halo.addColorStop(0.45, withAlpha(theme.text, 0.055 * pointer.active));
        halo.addColorStop(1, "transparent");
        ctx.fillStyle = halo;
        ctx.fillRect(
          pointer.x - 260,
          pointer.y - 260,
          520,
          520,
        );
      }

      for (const particle of particles) {
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;

        if (pointer.active > 0.01) {
          const dx = particle.x - pointer.x;
          const dy = particle.y - pointer.y;
          const distance = Math.hypot(dx, dy);
          if (distance < 190 && distance > 0.01) {
            const force = (1 - distance / 190) * pointer.active;
            particle.x += (dx / distance) * force * 0.8;
            particle.y += (dy / distance) * force * 0.8;
          }
        }

        if (particle.x < -30) particle.x = width + 30;
        if (particle.x > width + 30) particle.x = -30;
        if (particle.y < -30) particle.y = height + 30;
        if (particle.y > height + 30) particle.y = -30;
      }

      // Soft constellation lines between nearby nodes.
      ctx.lineWidth = 1;
      for (let i = 0; i < particles.length; i += 1) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j += 1) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distance = Math.hypot(dx, dy);
          if (distance < 135) {
            ctx.strokeStyle = withAlpha(theme.accent, (1 - distance / 135) * 0.16);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Lines and glow near the pointer.
      if (pointer.active > 0.01) {
        for (const particle of particles) {
          const distance = Math.hypot(
            particle.x - pointer.x,
            particle.y - pointer.y,
          );
          if (distance < 220) {
            const strength = 1 - distance / 220;
            ctx.strokeStyle = particle.color;
            ctx.globalAlpha = strength * pointer.active * 0.42;
            ctx.beginPath();
            ctx.moveTo(particle.x, particle.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
        ctx.strokeStyle = withAlpha(theme.text, 0.28 * pointer.active);
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 10, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Expanding click/tap rings.
      for (let index = pulses.length - 1; index >= 0; index -= 1) {
        const pulse = pulses[index];
        pulse.age += delta * 0.035;
        if (pulse.age >= 1) {
          pulses.splice(index, 1);
          continue;
        }
        ctx.strokeStyle = withAlpha(theme.accent, (1 - pulse.age) * 0.45);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, 18 + pulse.age * 105, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Drifting characters and glowing dots.
      for (const particle of particles) {
        const pulse = 0.72 + Math.sin(now * 0.0014 + particle.phase) * 0.28;
        const pointerDistance = Math.hypot(
          particle.x - pointer.x,
          particle.y - pointer.y,
        );
        const pointerBoost =
          pointer.active > 0.01 && pointerDistance < 190
            ? (1 - pointerDistance / 190) * 0.5
            : 0;

        ctx.fillStyle = particle.color;
        ctx.globalAlpha = 0.2 + pulse * 0.2 + pointerBoost;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        ctx.fill();

        if (particle.char) {
          ctx.globalAlpha = 0.25 + pulse * 0.16 + pointerBoost;
          ctx.font = `500 ${13 + particle.radius * 2}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          ctx.fillText(
            particle.char,
            particle.x + particle.radius * 2.6,
            particle.y - particle.radius * 1.6,
          );
        }
        ctx.globalAlpha = 1;
      }

      if (onScreen && !document.hidden) {
        raf = requestAnimationFrame(draw);
      }
    }

    function setPointer(event: PointerEvent) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = 1;
    }

    function onPointerDown(event: PointerEvent) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = 1;
      pulses.push({ x: event.clientX, y: event.clientY, age: 0 });
      if (pulses.length > 6) pulses.shift();
    }

    function onPointerLeave() {
      pointer.active = 0;
    }

    function handleVisibility() {
      if (document.hidden) {
        cancelAnimationFrame(raf);
      } else if (onScreen) {
        lastTime = performance.now();
        raf = requestAnimationFrame(draw);
      }
    }

    resize();
    lastTime = performance.now();
    raf = requestAnimationFrame(draw);

    const observer =
      "IntersectionObserver" in window && host
        ? new IntersectionObserver(
            ([entry]) => {
              onScreen = entry.isIntersecting;
              cancelAnimationFrame(raf);
              if (onScreen) {
                lastTime = performance.now();
                raf = requestAnimationFrame(draw);
              }
            },
            { rootMargin: "80px" },
          )
        : null;
    if (observer && host) observer.observe(host);

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", setPointer, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", setPointer);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={`pointer-events-none fixed inset-0 z-0 hidden h-full w-full md:block ${className}`}
    />
  );
}
