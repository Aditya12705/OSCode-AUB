import { PageHeader } from "@/components/ui/page-header";

/** Loading / configuration screens for the account area, in the shared header style. */
export function ProfileStateScreen({
  title = "Your profile.",
  message,
  busy = true,
}: {
  title?: string;
  message: string;
  busy?: boolean;
}) {
  return (
    <main id="main" aria-busy={busy} className="mobile-light bg-[var(--color-background)] text-[var(--color-text)]">
      <PageHeader branchLabel="git config user">
        <p className="font-mono text-xs text-cyan">Your OSCode account</p>
        <h1 className="mt-4 font-display text-display font-semibold text-paper">
          {title}
        </h1>
        <p className="mt-4 max-w-[32rem] text-lede text-muted-dark">
          {message}
        </p>
      </PageHeader>
      <section className="min-h-[24rem] bg-[var(--color-background)] pt-12">
        {busy && (
          <div
            aria-hidden
            className="mx-auto grid max-w-[84rem] gap-4 px-4 sm:px-10"
          >
            <span className="h-12 w-full max-w-xl animate-pulse rounded-[var(--radius-card)] bg-void/10" />
            <span className="h-12 w-full max-w-xl animate-pulse rounded-[var(--radius-card)] bg-void/8" />
            <span className="h-12 w-full max-w-xl animate-pulse rounded-[var(--radius-card)] bg-void/8" />
          </div>
        )}
      </section>
    </main>
  );
}
