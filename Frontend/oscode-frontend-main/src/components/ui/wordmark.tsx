import Link from "next/link";

/** Crisp vector OSCode keyhole mark matching the official brand emblem. */
export function KeyholeMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className={className}
      fill="none"
    >
      <circle cx="50" cy="50" r="48" fill="var(--color-cyan)" />
      <circle cx="50" cy="50" r="34" fill="var(--color-background)" />
      <path
        d="M48 24C41 31 37 39 37 46C37 52 40.5 56.5 45 58.5L38 81H62L55 58.5C59.5 56.5 63 52 63 46C63 39 56 36 52 31C49.5 28 48.5 25.5 48 24Z"
        fill="var(--color-cyan)"
      />
    </svg>
  );
}

export function Wordmark({
  className = "",
  tone = "dark",
}: {
  className?: string;
  tone?: "dark" | "light";
}) {
  return (
    <Link
      href="/"
      aria-label="OSCode home"
      className={`inline-flex items-center gap-2.5 font-display text-xl leading-none font-semibold tracking-[-0.04em] ${
        tone === "dark" ? "text-paper" : "text-[var(--color-text)]"
      } ${className}`}
    >
      <KeyholeMark className="size-7 shrink-0" />
      <span>
        OS
        <span className={tone === "dark" ? "text-cyan" : "text-[var(--color-accent)]"}>
          Code
        </span>
      </span>
    </Link>
  );
}
