"use client";

import { useEffect, useRef } from "react";

/**
 * Soft cursor light for the hero and 404 only. There is no visible cone or
 * disc — just a faint radial falloff that follows the pointer.
 */
export function Flashlight({ className = "" }: { className?: string }) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const lightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const light = lightRef.current;
    if (!wrapper || !light) return;
    const wrapperEl: HTMLDivElement = wrapper;
    const lightEl: HTMLDivElement = light;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const parent = wrapperEl.parentElement;
    if (!parent) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frame = 0;
    let visible = false;

    function move(event: PointerEvent) {
      const rect = wrapperEl.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        lightEl.style.opacity = "0";
        return;
      }
      targetX = x;
      targetY = y;
      if (!visible) {
        currentX = x;
        currentY = y;
        visible = true;
      }
      lightEl.style.opacity = "1";
      if (!frame) frame = requestAnimationFrame(tick);
    }

    function tick() {
      frame = 0;
      currentX += (targetX - currentX) * 0.16;
      currentY += (targetY - currentY) * 0.16;
      lightEl.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      if (
        Math.abs(targetX - currentX) > 0.4 ||
        Math.abs(targetY - currentY) > 0.4
      ) {
        frame = requestAnimationFrame(tick);
      }
    }

    function leave() {
      lightEl.style.opacity = "0";
    }

    parent.addEventListener("pointermove", move, { passive: true });
    parent.addEventListener("pointerleave", leave);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      parent.removeEventListener("pointermove", move);
      parent.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      aria-hidden
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <div
        ref={lightRef}
        className="os-flashlight"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: 560,
          height: 560,
          marginLeft: -280,
          marginTop: -280,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, var(--color-accent-soft), color-mix(in srgb, var(--color-text) 4.5%, transparent) 38%, transparent 68%)",
          opacity: 0,
          transition: "opacity 0.35s ease",
          willChange: "transform",
        }}
      />
    </div>
  );
}
