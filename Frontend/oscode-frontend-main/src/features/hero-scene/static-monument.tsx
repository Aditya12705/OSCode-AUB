/**
 * Still, well-lit fallback for no-WebGL and prefers-reduced-motion.
 * No pointer tracking: a fixed cyan rim + warm key glow around the keyhole.
 */
export function StaticMonument({
  className = "",
  variant = "hero",
}: {
  className?: string;
  variant?: "hero" | "notfound";
}) {
  return (
    <div
      aria-hidden="true"
      className={`relative grid place-items-center overflow-hidden ${className}`}
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 55% at 68% 38%, color-mix(in srgb, var(--color-text) 16%, transparent), transparent 60%), radial-gradient(55% 60% at 26% 55%, color-mix(in srgb, var(--color-accent) 24%, transparent), transparent 62%)",
        }}
      />
      <svg
        viewBox="0 0 200 320"
        className={
          variant === "notfound"
            ? "relative h-full max-h-[70vh] w-auto"
            : "relative h-[62%] max-h-[70vh] w-auto"
        }
        fill="none"
      >
        <defs>
          <linearGradient id="stone" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--color-raised)" />
            <stop offset="0.55" stopColor="var(--color-surface)" />
            <stop offset="1" stopColor="var(--color-background)" />
          </linearGradient>
          <linearGradient id="rim" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="var(--color-accent)" stopOpacity="0.95" />
            <stop offset="0.5" stopColor="var(--color-accent)" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <path
          d="M42 306V96a58 58 0 0 1 116 0v210Z"
          fill="url(#stone)"
          stroke="var(--color-border)"
          strokeWidth="1.5"
        />
        <path
          d="M42 306V96a58 58 0 0 1 58-58"
          stroke="url(#rim)"
          strokeWidth="3"
        />
        <path
          d="M100 120a26 26 0 0 0-20 42l-12 58h64l-12-58a26 26 0 0 0-20-42Z"
          fill="var(--color-background)"
          stroke="var(--color-accent)"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}
