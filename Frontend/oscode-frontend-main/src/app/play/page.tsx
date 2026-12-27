import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { InteractiveBackground } from "@/components/interactive-background";
import { Button } from "@/components/ui/button";
import { siteData } from "@/content/site-data";

export const metadata: Metadata = {
  title: "Merge Rush",
  description: siteData.arcade.summary,
};

export default function PlayPage() {
  return (
    <>
      <main id="main" className="mobile-light relative isolate min-h-svh overflow-x-clip bg-[var(--color-background)] pt-32 pb-16 text-[var(--color-text)] sm:pt-40">
        <InteractiveBackground />
        <section className="relative z-10 mx-auto max-w-[84rem] px-4 sm:px-10">
          <p className="text-[0.7rem] font-medium tracking-[0.42em] text-[var(--color-muted)] uppercase">
            Arcade
          </p>
          <h1
            className="mt-5 text-[clamp(2.6rem,1.6rem+5vw,6rem)] leading-[0.95] font-light text-[var(--color-text)]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            {siteData.arcade.title}
          </h1>
          <p className="mt-5 max-w-[38rem] text-base leading-relaxed text-[var(--color-muted)] sm:text-lg">
            {siteData.arcade.summary}
          </p>

          <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-8">
              <div className="relative overflow-hidden rounded-[2px] border border-[var(--color-text)]/12 bg-[var(--color-surface)] p-5 sm:p-8">
                <div className="flex items-center justify-between border-b border-[var(--color-text)]/10 pb-3 font-mono text-[0.68rem] tracking-[0.14em] text-[var(--color-muted)] uppercase">
                  <span>main / feat / fix</span>
                  <span>45–90s run</span>
                </div>
                <svg
                  aria-hidden
                  viewBox="0 0 640 320"
                  className="mt-6 w-full"
                  fill="none"
                >
                  <line x1="150" y1="20" x2="150" y2="300" stroke="var(--color-border)" strokeWidth="2" />
                  <line x1="320" y1="20" x2="320" y2="300" stroke="var(--color-accent)" strokeWidth="2" />
                  <line x1="490" y1="20" x2="490" y2="300" stroke="var(--color-border)" strokeWidth="2" />
                  <circle cx="150" cy="80" r="11" fill="var(--color-background)" stroke="var(--color-accent)" strokeWidth="3" />
                  <circle cx="320" cy="130" r="11" fill="var(--color-accent)" />
                  <path d="M490 96l12 7v14l-12 7-12-7v-14z" stroke="var(--color-text)" strokeWidth="2.5" />
                  <rect x="118" y="190" width="64" height="16" rx="2" fill="var(--color-danger)" />
                  <rect x="458" y="214" width="64" height="16" rx="2" fill="var(--color-danger)" />
                  <circle cx="320" cy="250" r="16" fill="var(--color-surface)" stroke="var(--color-accent)" strokeWidth="3" />
                  <circle cx="320" cy="250" r="5" fill="var(--color-text)" />
                </svg>
                <p className="mt-6 border-t border-[var(--color-text)]/10 pt-4 font-mono text-xs text-[var(--color-muted)]">
                  {siteData.arcade.controlsDesktop}
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-4">
                <Button href="/join" size="lg">
                  Join to save scores
                </Button>
                <Button href="/" variant="ghost-dark" size="lg" arrow={false}>
                  Back to home
                </Button>
              </div>
            </div>

            <aside className="lg:col-span-4">
              <div className="rounded-[2px] border border-[var(--color-text)]/12 bg-[var(--color-surface)] p-6">
                <p className="text-[0.68rem] tracking-[0.3em] text-[var(--color-muted)] uppercase">
                  Scoring
                </p>
                <ul className="mt-4 grid gap-3 text-sm text-[var(--color-text)]">
                  <li className="flex items-center justify-between border-b border-[var(--color-text)]/10 pb-3">
                    <span>Commits</span>
                    <span className="font-mono text-[var(--color-accent)]">+10</span>
                  </li>
                  <li className="flex items-center justify-between border-b border-[var(--color-text)]/10 pb-3">
                    <span>Code Review shield</span>
                    <span className="font-mono text-[var(--color-accent)]">1 hit</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>Bugs &amp; conflicts</span>
                    <span className="font-mono text-[var(--color-danger)]">avoid</span>
                  </li>
                </ul>
                <p className="mt-5 text-xs leading-relaxed text-[var(--color-muted)]">
                  The playable run and the public leaderboard arrive with the
                  backend. Scores from signed-in accounts only.
                </p>
              </div>
            </aside>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
