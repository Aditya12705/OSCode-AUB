import type { ReactNode } from "react";
import { Reveal } from "@/components/motion/reveal";

/**
 * Dark cinematic page header shared across sub-routes.
 * No drafting grid, no terminal labels: void, soft light falloff and grain.
 */
export function PageHeader({
  children,
  art,
  className = "",
}: {
  children: ReactNode;
  art?: ReactNode;
  branchLabel?: string;
  className?: string;
}) {
  return (
    <header
      className={`grain relative isolate z-10 overflow-hidden border-b border-[var(--color-text)]/10 bg-transparent pt-28 pb-16 text-[var(--color-text)] sm:pt-32 sm:pb-24 ${className}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(70% 60% at 75% 10%, color-mix(in srgb, var(--color-accent) 10%, transparent), transparent 60%), radial-gradient(90% 80% at 50% 100%, color-mix(in srgb, var(--color-background) 70%, transparent), transparent 70%)",
        }}
      />
      {art}
      <div className="relative z-10 mx-auto max-w-[84rem] px-4 sm:px-10">
        <Reveal>{children}</Reveal>
      </div>
    </header>
  );
}
