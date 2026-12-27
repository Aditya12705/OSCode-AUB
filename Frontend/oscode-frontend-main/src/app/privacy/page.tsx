import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { InteractiveBackground } from "@/components/interactive-background";
import { PageHeader } from "@/components/ui/page-header";
import { siteData } from "@/content/site-data";

export const metadata: Metadata = {
  title: "Privacy",
  description: `How ${siteData.brand.fullTitle} handles your information.`,
};

const SECTIONS = [
  {
    title: "What we collect",
    body: "Your name, enrollment number, branch, year, optional profile photo, and the events you register for or attend. Google sign-in gives us your name and email address.",
  },
  {
    title: "Why we collect it",
    body: "To verify that you are a student member, manage event registrations, take attendance with your personal QR, and keep the chapter community safe.",
  },
  {
    title: "Who can see it",
    body: "Chapter administrators can see your profile and attendance record. Other members only see your name, role and the links you choose to share on the team page. Enrollment numbers are never public.",
  },
  {
    title: "How to request deletion",
    body: "Ask a chapter admin to delete your account data, or email the chapter contact once it is published. We will remove your profile and attendance records.",
  },
];

export default function PrivacyPage() {
  return (
    <>
      <main id="main" className="mobile-light relative isolate overflow-x-clip bg-[var(--color-background)] text-[var(--color-text)]">
        <InteractiveBackground />
        <PageHeader>
          <p className="text-[0.68rem] tracking-[0.34em] text-[var(--color-muted)] uppercase">
            DRAFT · Privacy
          </p>
          <h1
            className="mt-5 max-w-[16ch] text-[clamp(2.4rem,1.6rem+4vw,5rem)] leading-[0.98] font-light text-[var(--color-text)]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Your data, explained.
          </h1>
          <p className="mt-5 max-w-[34rem] text-base leading-relaxed text-[var(--color-muted)]">
            This page is a draft and will be reviewed before launch.
          </p>
        </PageHeader>
        <section className="relative z-10 bg-transparent py-16 sm:py-24">
          <div className="mx-auto max-w-[84rem] px-4 sm:px-10">
            <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
              {SECTIONS.map((section, index) => (
                <article
                  key={section.title}
                  className="grid gap-4 py-8 sm:grid-cols-12 sm:gap-8"
                >
                  <span className="font-mono text-xs text-[var(--color-accent)] sm:col-span-1">
                    0{index + 1}
                  </span>
                  <h2
                    className="text-[clamp(1.6rem,1.1rem+1.8vw,2.6rem)] leading-[1] font-light text-[var(--color-text)] sm:col-span-4"
                    style={{ fontFamily: "var(--font-serif)" }}
                  >
                    {section.title}
                  </h2>
                  <p className="max-w-[42rem] text-base leading-relaxed text-[var(--color-muted)] sm:col-span-7">
                    {section.body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
