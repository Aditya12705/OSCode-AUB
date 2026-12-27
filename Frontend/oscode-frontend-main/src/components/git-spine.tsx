import type { ReactNode } from "react";

type GitSectionProps = {
  id?: string;
  tone?: "dark" | "light";
  branchLabel: string;
  activeNode?: boolean;
  children: ReactNode;
  className?: string;
};

/**
 * Structural section wrapper carrying the continuous living git spine.
 * Mobile: vertical rail along the left gutter (x = 20px).
 * Desktop: aligned along the left column of the 84rem container.
 */
export function GitSection({
  id,
  tone = "dark",
  branchLabel,
  activeNode = false,
  children,
  className = "",
}: GitSectionProps) {
  const isDark = tone === "dark";

  return (
    <section
      id={id}
      className={`relative isolate border-b ${
        isDark
          ? "on-dark grain drafting-grid border-hairline-dark bg-void text-paper"
          : "border-[var(--color-text)]/15 bg-[var(--color-background)] text-[var(--color-text)]"
      } ${className}`}
    >
      <div className="relative mx-auto max-w-[84rem] px-4 sm:px-10">
        {/* Continuous vertical git branch spine */}
        <div
          aria-hidden
          className={`pointer-events-none absolute top-0 bottom-0 left-5 w-px sm:left-10 ${
            isDark ? "bg-cyan/45" : "bg-cyan-deep/35"
          }`}
        />

        <div className="relative pl-7 sm:pl-10">
          {/* Commit node + branch ref */}
          <div className="flex flex-wrap items-center gap-3 pt-14 pb-6 sm:pt-20 sm:pb-8">
            <span
              aria-hidden
              className={`absolute left-[0.0625rem] size-3 -translate-x-1/2 rounded-full border-2 sm:left-0 ${
                activeNode
                  ? isDark
                    ? "border-cyan bg-cyan"
                    : "border-cyan-deep bg-cyan-deep"
                  : isDark
                    ? "border-cyan bg-void"
                    : "border-cyan-deep bg-[var(--color-background)]"
              }`}
            />
            <span
              className={`font-mono text-xs font-medium tracking-[0.06em] ${
                isDark ? "text-cyan" : "text-[var(--color-accent)]"
              }`}
            >
              {branchLabel}
            </span>
          </div>

          <div className="pb-16 sm:pb-24">{children}</div>
        </div>
      </div>
    </section>
  );
}
