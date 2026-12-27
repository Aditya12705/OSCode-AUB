import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/footer";
import { PageHeader } from "@/components/ui/page-header";

/** Full-page loading / error state for a single event. Safe to render on server or client. */
export function EventStateScreen({
  title,
  message,
  tone,
}: {
  title: string;
  message?: string;
  tone: "loading" | "error";
}) {
  return (
    <>
      <main id="main" aria-busy={tone === "loading"} className="mobile-light bg-[var(--color-background)] text-[var(--color-text)]">
        <PageHeader branchLabel="git show event">
          <Link
            href="/events"
            className="inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-hairline-dark bg-surface px-4 text-[0.62rem] font-semibold tracking-[0.2em] text-paper uppercase transition-colors hover:border-cyan hover:text-cyan"
          >
            <ArrowLeft size={15} aria-hidden /> All events
          </Link>
          <h1 className="mt-8 max-w-3xl font-display text-display font-light text-paper">
            {title}
          </h1>
          {tone === "loading" ? (
            <div
              role="status"
              aria-label="Loading event"
              className="mt-8 grid max-w-xl gap-3"
            >
              <span className="h-4 w-full animate-pulse rounded-[var(--radius-card)] bg-surface" />
              <span className="h-4 w-4/5 animate-pulse rounded-[var(--radius-card)] bg-surface" />
            </div>
          ) : (
            message && (
              <p role="alert" className="mt-5 max-w-xl text-lede text-muted-dark">
                {message}
              </p>
            )
          )}
        </PageHeader>
        <div className="min-h-24 bg-[var(--color-background)]" />
      </main>
      <Footer />
    </>
  );
}
