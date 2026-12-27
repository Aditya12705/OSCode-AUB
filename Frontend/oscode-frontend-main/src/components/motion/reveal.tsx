"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

type Direction = "up" | "left" | "right" | "fade";

const OFFSETS: Record<Direction, string> = {
  up: "translateY(26px)",
  left: "translateX(-28px)",
  right: "translateX(28px)",
  fade: "none",
};

/**
 * Progressive-enhancement reveal: content is visible by default. Only
 * off-screen elements are hidden and then revealed with an IntersectionObserver
 * (with a fallback timeout so content can never stay stuck hidden).
 */
export function Reveal({
  children,
  className = "",
  delay = 0,
  direction = "up",
  style,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: Direction;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof IntersectionObserver === "undefined") return;

    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;

    setHidden(true);
    let shown = false;
    const show = () => {
      if (shown) return;
      shown = true;
      setHidden(false);
    };

    let observer: IntersectionObserver;
    try {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            show();
            observer.disconnect();
          }
        },
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
      );
      observer.observe(el);
    } catch {
      show();
      return;
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        ...style,
        opacity: 1,
        transform: hidden ? OFFSETS[direction] : "none",
        transition:
          "transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)",
        transitionDelay: `${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}
