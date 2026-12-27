"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-provider";
import { Reveal } from "@/components/motion/reveal";
import { siteData } from "@/content/site-data";

const STEPS = [
  {
    title: "Sign in with Google",
    body: "Use your Google account so the chapter can verify your OSCode membership.",
  },
  {
    title: "Complete your profile",
    body: "Add your name, enrollment number, branch and year. Your enrollment number is never public.",
  },
  {
    title: "Get your QR",
    body: "Show your personal attendance QR at events for quick check-in.",
  },
];

const MEMBER_LINKS = [
  {
    title: "Find your next event",
    body: "Browse upcoming sessions and reserve a seat.",
    href: "/events",
  },
  {
    title: "Meet the chapter team",
    body: "See who is building OSCode at Amity Bengaluru.",
    href: "/team",
  },
  {
    title: "Update your profile",
    body: "Keep your branch, year and photo current.",
    href: "/profile",
  },
];

/** Final CTA slide: join the community, or a member welcome when signed in. */
export function JoinSlide() {
  const { status, profile } = useAuth();
  const signedIn = status === "authenticated";
  const firstName = profile?.fullName?.trim().split(/\s+/)[0];

  return (
    <section
      id="join-slide"
      aria-label={signedIn ? "Your OSCode community" : "Join the community"}
      className="home-slide mobile-light relative flex w-full flex-col justify-center overflow-hidden bg-[var(--color-background)] py-10 text-[var(--color-text)] sm:min-h-[100svh] sm:py-24"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,color-mix(in_srgb, var(--color-accent)_10%,transparent),transparent_58%)]"
      />

      <div className="relative mx-auto flex w-full max-w-[84rem] flex-1 flex-col justify-center px-4 sm:px-10">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-16">
          <Reveal className="lg:col-span-7">
            <p className="font-mono text-[0.64rem] font-semibold tracking-[0.22em] text-[var(--color-accent)] uppercase">
              {signedIn ? "welcome back" : "join"}
            </p>
            <h2
              className="mt-3 max-w-[12ch] text-[clamp(2.8rem,2.1rem+4.6vw,5.8rem)] leading-[0.94] font-semibold text-[var(--color-text)] [text-wrap:balance]"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              {signedIn
                ? firstName
                  ? `${firstName}, you’re all set.`
                  : "You’re all set."
                : "It’s time to join the community."}
            </h2>
            <p className="mt-6 max-w-[36rem] text-base leading-relaxed text-[var(--color-muted)] sm:text-lg">
              {signedIn
                ? "You’re signed in to OSCode. Explore upcoming sessions, see who’s building with you, or update your profile whenever you need."
                : `${siteData.join.body} Join the chapter, make your first commit, and find people to build with.`}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
              {signedIn ? (
                <>
                  <Button href="/events" size="lg">
                    Explore events
                  </Button>
                  <Button href="/profile" variant="ghost-dark" size="lg" arrow={false}>
                    View profile
                  </Button>
                </>
              ) : (
                <>
                  <Button href="/join" size="lg">
                    {siteData.join.joinCtaLabel}
                  </Button>
                  <Button href="/signin" variant="ghost-dark" size="lg" arrow={false}>
                    Sign in
                  </Button>
                </>
              )}
            </div>
          </Reveal>

          <Reveal className="lg:col-span-5" delay={140} direction="right">
            <div className="rounded-[2px] border border-[var(--color-border)] bg-[var(--color-surface)]/85 p-6 sm:p-7">
              <p className="font-mono text-[0.62rem] tracking-[0.14em] text-[var(--color-accent)] uppercase">
                {signedIn ? "Your OSCode" : "How it works"}
              </p>

              {signedIn ? (
                <div className="mt-5 grid gap-2">
                  {MEMBER_LINKS.map((item, index) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group flex items-start gap-4 rounded-[2px] p-2.5 transition-colors hover:bg-[var(--color-text)]/[0.04]"
                    >
                      <span
                        aria-hidden
                        className="mt-0.5 font-mono text-[0.68rem] text-[var(--color-accent)]"
                      >
                        0{index + 1}
                      </span>
                      <span className="min-w-0">
                        <span
                          className="flex items-center gap-1.5 text-xl leading-tight font-light text-[var(--color-text)] transition-colors group-hover:text-[var(--color-accent)]"
                          style={{ fontFamily: "var(--font-serif)" }}
                        >
                          {item.title}
                          <ArrowUpRight size={14} aria-hidden />
                        </span>
                        <span className="mt-1 block text-sm leading-relaxed text-[var(--color-muted)]">
                          {item.body}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <ol className="mt-5 grid gap-5">
                  {STEPS.map((step, index) => (
                    <li key={step.title} className="flex gap-4">
                      <span
                        aria-hidden
                        className="mt-0.5 font-mono text-[0.68rem] text-[var(--color-accent)]"
                      >
                        0{index + 1}
                      </span>
                      <div>
                        <h3
                          className="text-xl leading-tight font-light text-[var(--color-text)]"
                          style={{ fontFamily: "var(--font-serif)" }}
                        >
                          {step.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-[var(--color-muted)]">
                          {step.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
