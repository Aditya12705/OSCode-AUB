import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { InteractiveBackground } from "@/components/interactive-background";
import { TeamPhotoWall } from "@/features/team/team-photo-wall";
import { siteData } from "@/content/site-data";

export const metadata: Metadata = {
  title: "Team",
  description: `Meet the team behind ${siteData.brand.fullTitle}.`,
};

export default function TeamPage() {
  return (
    <>
      <main
        id="main"
        className="mobile-light relative isolate overflow-x-clip bg-[var(--color-background)] text-[var(--color-text)]"
      >
        <InteractiveBackground />
        <div className="relative z-10 mx-auto max-w-[84rem] px-4 pt-28 pb-20 sm:px-10 sm:pt-32">
          <header className="border-b border-[var(--color-border)] pb-9">
            <p className="text-sm font-medium text-[var(--color-accent)]">Our team</p>
            <h1
              className="mt-4 max-w-[14ch] text-[clamp(3rem,2rem+4.5vw,6rem)] leading-[0.92] font-light text-[var(--color-text)]"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              Meet the people behind the commits.
            </h1>
            <p className="mt-5 max-w-[38rem] text-base leading-relaxed text-[var(--color-muted)]">
              Students who show up, share what they know and build things
              together. Say hello, follow their work or come build with us.
            </p>
          </header>
          <div className="mt-10">
            <TeamPhotoWall />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
