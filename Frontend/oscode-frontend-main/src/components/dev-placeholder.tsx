import type { ReactNode } from "react";

/**
 * Clearly labelled development-only placeholder so empty pages can be reviewed
 * without inventing real content. Never rendered in production.
 */
export function DevPlaceholder({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-hairline-dark bg-surface p-6 sm:p-8">
      <p className="inline-flex items-center gap-2 rounded-[var(--radius-card)] border border-hairline-dark bg-void px-2.5 py-1 font-mono text-[0.7rem] tracking-[0.06em] text-action uppercase">
        <span aria-hidden className="size-1.5 rounded-full bg-[var(--color-text)]" />
        Dev placeholder · hidden in production
      </p>
      <h2 className="mt-4 font-display text-2xl font-semibold text-paper">
        {title}
      </h2>
      <p className="mt-2 max-w-[38rem] text-sm leading-relaxed text-muted-dark">
        {note}
      </p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}
