"use client";

import { QuizInvite } from "@/features/quiz/live";
import { useEffect, type MouseEvent } from "react";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import { siteData } from "@/content/site-data";
import { Flashlight } from "@/components/motion/flashlight";
import { MatrixBackground } from "./matrix-background";
import { EventsSlide } from "./events-slide";
import { TeamSlide } from "./team-slide";
import { WhoWeAre } from "./who-we-are";
import { JoinSlide } from "./join-slide";
import { useAuth } from "@/features/auth/auth-provider";

export function LandingPage() {
  const reduce = useReducedMotion();
  const { status } = useAuth();
  const signedIn = status === "authenticated";
  const scrollY = useMotionValue(0);

  function handleHeroCta(event: MouseEvent<HTMLAnchorElement>) {
    if (!signedIn) return;
    event.preventDefault();
    const target = document.getElementById("events-slide");
    if (!target) return;
    const lenis = (
      window as Window & {
        __oscodeLenis?: {
          scrollTo: (
            target: HTMLElement,
            options?: { duration?: number },
          ) => void;
        };
      }
    ).__oscodeLenis;
    if (lenis) lenis.scrollTo(target, { duration: 1.1 });
    else target.scrollIntoView({ behavior: "smooth" });
  }

  useEffect(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      scrollY.set(Math.min(window.scrollY, window.innerHeight));
    };
    const schedule = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [scrollY]);

  const progress = useTransform(scrollY, (y) => {
    const viewport =
      typeof window !== "undefined" ? window.innerHeight : 900;
    return Math.min(1, Math.max(0, y / Math.max(viewport, 1)));
  });

  const bgScale = useTransform(progress, [0, 1], [1, 1.38]);
  const bgOpacity = useTransform(progress, [0, 0.8, 1], [1, 0.62, 0.25]);
  const heroY = useTransform(progress, [0, 1], [0, -120]);
  const heroScale = useTransform(progress, [0, 1], [1, 0.94]);
  const heroOpacity = useTransform(progress, [0, 0.5, 1], [1, 0.3, 0]);

  return (
    <>
      <section className="os-lp home-slide hero-sticky" aria-label="Hero">
        <motion.div
          className="bg"
          style={reduce ? undefined : { scale: bgScale, opacity: bgOpacity }}
        >
          <MatrixBackground />
        </motion.div>

        <Flashlight className="z-[1]" />

        <div className="page">
          <div aria-hidden className="h-[72px] shrink-0" />

          <QuizInvite />
          <div className="hero-meta anim" data-hero-dim style={{ ["--d" as string]: "0.08s" }}>
            <span>{siteData.brand.name}</span>
            <span aria-hidden className="hero-meta-dot">•</span>
            <span>{siteData.brand.chapter}</span>
          </div>

          <motion.div
            className="hero"
            style={
              reduce
                ? undefined
                : { y: heroY, scale: heroScale, opacity: heroOpacity }
            }
          >
            <h1 className="headline" data-hero-dim>
              <span className="line">Your first commit</span>
              <span className="line">starts here.</span>
            </h1>

            <p className="subhead anim" data-hero-dim style={{ ["--d" as string]: "0.28s" }}>
              {siteData.hero.subcopy}
            </p>

            <Link
              href={signedIn ? "#events-slide" : "/join"}
              onClick={handleHeroCta}
              className="cta anim"
              style={{ ["--d" as string]: "0.4s" }}
            >
              {signedIn ? "Explore" : "Join OSCode"}
            </Link>
          </motion.div>

          <div
            className="scroll-hint anim"
            data-hero-dim
            style={{ ["--d" as string]: "0.62s" }}
            aria-hidden
          >
            <span>Scroll to explore</span>
            <span className="scroll-hint-line" />
          </div>
        </div>
      </section>

      <WhoWeAre />
      <EventsSlide />
      <TeamSlide />
      <JoinSlide />
    </>
  );
}
