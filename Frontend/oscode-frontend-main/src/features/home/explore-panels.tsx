"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

const PANELS = [
  {
    id: "about",
    number: "01",
    title: "About the chapter",
    copy: "Students at Amity Bengaluru building, learning and shipping together.",
    href: "/about",
  },
  {
    id: "projects",
    number: "02",
    title: "Projects",
    copy: "Open-source builds made by students, for students.",
    href: "/projects",
  },
  {
    id: "gallery",
    number: "03",
    title: "Gallery",
    copy: "Moments from workshops, hackathons and campus sessions.",
    href: "/gallery",
  },
  {
    id: "play",
    number: "04",
    title: "Merge Rush",
    copy: "Steer the commit node across branches, grab shields and dodge bugs.",
    href: "/play",
  },
];

function PanelCard({
  panel,
  compact = false,
}: {
  panel: (typeof PANELS)[number];
  compact?: boolean;
}) {
  return (
    <Link
      href={panel.href}
      className={`group flex flex-col justify-between rounded-[2px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 transition-colors hover:border-[var(--color-accent)]/60 hover:bg-[var(--color-surface)] sm:p-7 ${
        compact
          ? "min-h-[210px]"
          : "h-[min(42vh,360px)] w-[min(76vw,420px)] shrink-0"
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-mono text-[0.65rem] tracking-[0.12em] text-[var(--color-accent)]">
            {panel.number}
          </span>
          <ArrowUpRight
            size={16}
            aria-hidden
            className="text-[var(--color-muted)] transition-colors group-hover:text-[var(--color-accent)]"
          />
        </div>
        <h3
          className="mt-4 text-[clamp(1.8rem,1.4rem+1.4vw,2.6rem)] leading-[1.02] font-light text-[var(--color-text)]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          {panel.title}
        </h3>
        <p className="mt-3 max-w-[26rem] text-sm leading-relaxed text-[var(--color-muted)]">
          {panel.copy}
        </p>
      </div>
      <span className="inline-flex items-center gap-1.5 text-[0.6rem] font-semibold tracking-[0.22em] text-[var(--color-text)] uppercase transition-colors group-hover:text-[var(--color-accent)]">
        Explore <ArrowUpRight size={13} aria-hidden />
      </span>
    </Link>
  );
}

/** Pinned horizontal panel section; stacks vertically on phones. */
export function ExplorePanels() {
  const containerRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);
  const [distance, setDistance] = useState(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const updateViewport = () => setIsDesktop(query.matches);
    updateViewport();
    query.addEventListener("change", updateViewport);
    return () => query.removeEventListener("change", updateViewport);
  }, []);

  const pinned = isDesktop && !reduce;

  useEffect(() => {
    if (!pinned) return;
    function measure() {
      const track = trackRef.current;
      if (!track) return;
      setDistance(Math.max(0, track.scrollWidth - window.innerWidth + 64));
    }
    measure();
    window.addEventListener("resize", measure);
    const observer = new ResizeObserver(measure);
    if (trackRef.current) observer.observe(trackRef.current);
    return () => {
      window.removeEventListener("resize", measure);
      observer.disconnect();
    };
  }, [pinned]);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);

  return (
    <section
      id="explore"
      ref={containerRef}
      aria-label="Explore the chapter"
      className="relative bg-[var(--color-background)] text-[var(--color-text)]"
      style={pinned ? { height: `calc(100svh + ${distance}px)` } : undefined}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb, var(--color-accent)_5%,transparent),transparent_55%)]"
      />

      <div
        className={
          pinned
            ? "sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden"
            : "relative py-24 sm:py-28"
        }
      >
        <div className="relative mx-auto w-full max-w-[84rem] px-4 sm:px-10">
          <p className="font-mono text-xs tracking-[0.1em] text-[var(--color-accent)]">
            explore
          </p>
          <h2
            className="mt-3 max-w-[18ch] text-[clamp(2.8rem,2rem+4vw,5.4rem)] leading-[0.95] font-light text-[var(--color-text)]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Keep exploring.
          </h2>
        </div>

        {pinned ? (
          <div className="relative mt-10">
            <motion.div
              ref={trackRef}
              style={{
                x,
                paddingLeft:
                  "max(1rem, calc((100vw - 84rem) / 2 + 2.5rem))",
              }}
              className="flex w-max gap-5 pr-10 will-change-transform"
            >
              {PANELS.map((panel) => (
                <PanelCard key={panel.id} panel={panel} />
              ))}
            </motion.div>
          </div>
        ) : (
          <div className="relative mx-auto mt-10 grid w-full max-w-[84rem] gap-4 px-4 sm:grid-cols-2 sm:px-10">
            {PANELS.map((panel) => (
              <PanelCard key={panel.id} panel={panel} compact />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
