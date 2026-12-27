"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { siteData } from "@/content/site-data";
import { KeyholeSceneLoader } from "@/features/hero-scene/keyhole-scene-loader";

/**
 * Look-test hero: "The Keyhole".
 * A dark stone monument (extruded OSCode keyhole) in a black void, lit by a
 * cyan rim and a pointer-driven flashlight. The HTML is readable before 3D loads.
 */
export function Hero() {
  const ref = useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const contentY = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0.1]);

  return (
    <section
      ref={ref}
      id="home"
      className="grain relative isolate min-h-svh overflow-hidden bg-[var(--color-background)] text-[var(--color-text)]"
    >
      {/* Vignette + light falloff */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            "radial-gradient(115% 90% at 50% 40%, transparent 40%, color-mix(in srgb, var(--color-background) 65%, transparent) 100%)",
        }}
      />

      {/* Monument stage: on top for phones, full-bleed behind the text on desktop */}
      <div className="pointer-events-none relative z-10 h-[44svh] min-h-[300px] w-full lg:absolute lg:inset-0 lg:h-full lg:min-h-0">
        <KeyholeSceneLoader className="h-full w-full" variant="hero" />
      </div>

      <motion.div
        style={reduce ? undefined : { y: contentY, opacity: contentOpacity }}
        className="relative z-20 mx-auto flex w-full max-w-[84rem] flex-col px-4 pb-10 sm:px-10 lg:min-h-svh lg:justify-center lg:pb-16"
      >
        <div className="flex flex-1 flex-col justify-end pt-4 lg:flex-none lg:justify-center lg:pt-0">
          <p className="text-[0.7rem] font-medium tracking-[0.42em] text-[var(--color-muted)] uppercase">
            OSCode · Amity Bengaluru
          </p>

          <h1
            className="mt-6 max-w-[16ch] text-[clamp(2.75rem,1.4rem+6.2vw,7.5rem)] leading-[0.92] font-light tracking-[-0.015em] text-[var(--color-text)] [text-wrap:balance] lg:max-w-[9.5ch]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Your first commit{" "}
            <em className="italic text-[var(--color-text)]/85">starts here.</em>
          </h1>

          <p className="mt-7 max-w-[34rem] text-base leading-relaxed text-[var(--color-muted)] sm:text-lg">
            {siteData.hero.subcopy}
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              href={siteData.hero.primaryCta.href}
              className="inline-flex min-h-12 min-w-[10.5rem] items-center justify-center rounded-[2px] bg-[var(--color-text)] px-8 text-[0.7rem] font-semibold tracking-[0.22em] text-[var(--color-background)] uppercase transition-colors hover:bg-[var(--color-text)]"
            >
              {siteData.hero.primaryCta.label}
            </Link>
            <Link
              href={siteData.hero.secondaryCta.href}
              className="inline-flex min-h-12 min-w-[10.5rem] items-center justify-center rounded-[2px] border border-[var(--color-text)]/45 px-8 text-[0.7rem] font-semibold tracking-[0.22em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-text)]"
            >
              {siteData.hero.secondaryCta.label}
            </Link>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
