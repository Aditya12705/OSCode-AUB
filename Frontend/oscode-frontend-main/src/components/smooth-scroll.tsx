"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { setLenis } from "@/lib/scroll-lenis";

declare global {
  interface Window {
    __oscodeLenis?: Lenis | null;
  }
}

/**
 * Responsive desktop smooth scroll. Touch devices keep native scrolling, and
 * reduced-motion users get instant scrolling.
 */
export function SmoothScroll() {
  useEffect(() => {
    const isDesktop = window.matchMedia(
      "(min-width: 1024px) and (pointer: fine)",
    ).matches;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!isDesktop || prefersReduced) return;

    const lenis = new Lenis({
      lerp: 0.08,
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 1,
    });

    setLenis(lenis);
    window.__oscodeLenis = lenis;
    const root = document.documentElement;
    root.classList.add("lenis-active");

    let scrollIdle = 0;
    function onScroll() {
      root.classList.add("is-scrolling");
      window.clearTimeout(scrollIdle);
      scrollIdle = window.setTimeout(() => {
        root.classList.remove("is-scrolling");
      }, 120);
    }
    lenis.on("scroll", onScroll);

    let frame = 0;
    function raf(time: number) {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    }
    frame = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(scrollIdle);
      root.classList.remove("is-scrolling");
      lenis.off("scroll", onScroll);
      setLenis(null);
      window.__oscodeLenis = null;
      lenis.destroy();
      root.classList.remove("lenis-active");
    };
  }, []);

  return null;
}
