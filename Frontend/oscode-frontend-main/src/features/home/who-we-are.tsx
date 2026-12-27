import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function WhoWeAre() {
  return (
    <section
      aria-label="Who we are"
      className="mobile-light relative overflow-hidden bg-[var(--color-background)] py-8 text-[var(--color-text)] sm:py-20"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 right-[8%] size-72 rounded-full bg-[var(--color-accent)]/10 blur-3xl"
      />
      <div className="relative mx-auto w-full max-w-[84rem] px-4 sm:px-10">
        <div className="grid gap-6 border-t border-[var(--color-border)] pt-7 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="font-mono text-[0.64rem] font-semibold tracking-[0.22em] text-[var(--color-accent)] uppercase">
              Who we are
            </p>
            <h2
              className="mt-3 max-w-[14ch] text-[clamp(2.55rem,2rem+3.2vw,4.8rem)] leading-[0.96] font-semibold text-[var(--color-text)] [text-wrap:balance]"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              Students learning by building together.
            </h2>
            <p className="mt-5 max-w-[42rem] text-base leading-relaxed text-[var(--color-muted)]">
              OSCode is the student technology chapter at Amity University
              Bengaluru. We host workshops, build nights and open-source sprints
              where anyone can learn in the open. Bring your curiosity and leave
              with something you made.
            </p>
          </div>
          <div className="lg:col-span-4 lg:flex lg:justify-end">
            <Link
              href="/about"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--color-text)] px-6 text-sm font-semibold text-[var(--color-background)] shadow-[0_12px_30px_color-mix(in_srgb, var(--color-accent)_20%,transparent)] transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-text)] active:scale-[0.97]"
            >
              More about us <ArrowUpRight size={16} aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
