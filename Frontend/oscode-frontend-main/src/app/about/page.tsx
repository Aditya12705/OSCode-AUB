import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { AuthAwareJoinButton } from "@/components/auth-aware-join-button";
import { PageHeader } from "@/components/ui/page-header";
import { siteData } from "@/content/site-data";
import { KeyholeSceneLoader } from "@/features/hero-scene/keyhole-scene-loader";
import { InteractiveBackground } from "@/components/interactive-background";

export const metadata: Metadata = {
  title: "About",
  description: `About ${siteData.brand.name} at ${siteData.brand.chapter}.`,
};

export default function AboutPage() {
  return (
    <>
      <main id="main" className="mobile-light relative isolate overflow-x-clip bg-[var(--color-background)] text-[var(--color-text)]">
        <InteractiveBackground />
        <PageHeader>
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-7">
              <p className="text-[0.68rem] font-medium tracking-[0.34em] text-[var(--color-muted)] uppercase">
                About OSCode
              </p>
              <h1
                className="mt-5 max-w-[18ch] text-[clamp(2.2rem,1.4rem+3.6vw,4.6rem)] leading-[1] font-light text-[var(--color-text)] [text-wrap:balance]"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                {siteData.about.statement}
              </h1>
              <p className="mt-6 max-w-[34rem] text-base leading-relaxed text-[var(--color-muted)] sm:text-lg">
                {siteData.about.body}
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <AuthAwareJoinButton size="lg" />
                <Button
                  href={siteData.brand.officialSiteUrl}
                  variant="ghost-dark"
                  size="lg"
                  external
                >
                  {siteData.brand.officialSiteLabel}
                </Button>
              </div>
            </div>

            <div className="relative lg:col-span-5">
              <div className="relative aspect-square w-full overflow-hidden rounded-[2px] border border-[var(--color-border)] bg-[var(--color-background)]">
                <KeyholeSceneLoader className="h-full w-full" variant="notfound" />
                <span
                  aria-hidden
                  className="absolute inset-x-6 bottom-5 h-px bg-gradient-to-r from-transparent via-[var(--color-accent)]/50 to-transparent"
                />
              </div>
              <p className="mt-3 text-center text-[0.62rem] tracking-[0.3em] text-[var(--color-muted)] uppercase">
                Your first commit starts here
              </p>
            </div>
          </div>
        </PageHeader>

        <section className="relative z-10 bg-transparent py-16 sm:py-24">
          <div className="mx-auto max-w-[84rem] px-4 sm:px-10">
            <p className="text-[0.68rem] font-medium tracking-[0.34em] text-[var(--color-muted)] uppercase">
              What we do
            </p>
            <div className="mt-10 divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
              {siteData.about.pillars.map((pillar, index) => (
                <article
                  key={pillar.title}
                  className="grid gap-4 py-8 sm:grid-cols-12 sm:gap-8"
                >
                  <span
                    className="font-mono text-xs text-[var(--color-accent)] sm:col-span-1"
                    aria-hidden
                  >
                    0{index + 1}
                  </span>
                  <h2
                    className="text-[clamp(1.8rem,1.2rem+2.4vw,3.2rem)] leading-[1] font-light text-[var(--color-text)] sm:col-span-5"
                    style={{ fontFamily: "var(--font-serif)" }}
                  >
                    {pillar.title}
                  </h2>
                  <p className="max-w-[42rem] text-base leading-relaxed text-[var(--color-muted)] sm:col-span-6">
                    {pillar.body}
                  </p>
                </article>
              ))}
            </div>

            {siteData.about.story && (
              <div className="mt-16 border-t border-[var(--color-border)] pt-10">
                <h2
                  className="text-3xl font-light text-[var(--color-text)]"
                  style={{ fontFamily: "var(--font-serif)" }}
                >
                  Chapter story
                </h2>
                <p className="mt-3 max-w-[46rem] text-base leading-relaxed text-[var(--color-muted)]">
                  {siteData.about.story}
                </p>
              </div>
            )}

            {siteData.about.meetupSchedule && (
              <div className="mt-10 rounded-[2px] border border-[var(--color-border)] p-6">
                <p className="text-[0.68rem] tracking-[0.3em] text-[var(--color-muted)] uppercase">
                  Campus sessions
                </p>
                <p className="mt-2 text-xl font-light text-[var(--color-text)]">
                  {siteData.about.meetupSchedule.cadence}
                </p>
                <p className="mt-1 text-sm text-[var(--color-muted)]">
                  {siteData.about.meetupSchedule.location}
                </p>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
