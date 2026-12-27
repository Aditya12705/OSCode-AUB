"use client";

import { useEffect, type ReactNode } from "react";

/** Subtle page transition; Next remounts templates on navigation. */
export default function Template({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    if (window.location.hash) return;

    const resetToTop = () => {
      const lenis = window.__oscodeLenis;
      if (lenis) {
        lenis.scrollTo(0, { immediate: true, force: true });
      } else {
        window.scrollTo(0, 0);
      }
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    resetToTop();
    const frame = requestAnimationFrame(resetToTop);
    const timer = window.setTimeout(resetToTop, 80);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, []);

  return <div className="os-page-transition">{children}</div>;
}
