import { LOGO_POINTS } from "@/features/hero-scene/logo-points";

const CHARS = "01OSCODE<>/{}#*+=";

/**
 * Deterministic cover artwork built from the OSCode mark as dots + characters.
 * Used whenever an event has no banner image. Varies by event id.
 */
export function EventLogoArtwork({
  eventId,
  className = "",
}: {
  eventId: number;
  className?: string;
}) {
  const seed = Math.abs(eventId) || 1;
  const stride = 10 + (seed % 7);
  const variant = seed % 4;
  const rotate = (variant - 1.5) * 5;
  const flipX = variant === 2 ? -1 : 1;
  const points = LOGO_POINTS.filter((_, index) => index % stride === 0);

  return (
    <svg
      aria-hidden
      viewBox="0 0 1000 620"
      preserveAspectRatio="xMidYMid slice"
      className={`absolute inset-0 size-full ${className}`}
    >
      <rect width="1000" height="620" fill="var(--color-background)" />
      <g
        transform={`translate(500 310) rotate(${rotate}) scale(${flipX} 1) translate(-500 -310)`}
      >
        {points.map(([x, y], index) => {
          const cx = 500 + (x - 0.5) * 500;
          const cy = 310 + (y - 0.5) * 500;
          const random = (index * 9301 + seed * 49297) % 233280;
          const r = 1.1 + (random / 233280) * 1.7;
          const opacity = 0.34 + ((index * 7 + seed) % 60) / 100;
          if (index % 5 === 0) {
            const char = CHARS[(index + seed) % CHARS.length];
            return (
              <text
                key={`${index}-${x}`}
                x={cx}
                y={cy}
                fill="var(--color-accent)"
                fillOpacity={Math.min(0.9, opacity)}
                fontSize={9}
                textAnchor="middle"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {char}
              </text>
            );
          }
          return (
            <circle
              key={`${index}-${x}`}
              cx={cx}
              cy={cy}
              r={r}
              fill={index % 9 === 0 ? "var(--color-text)" : "var(--color-accent)"}
              fillOpacity={opacity}
            />
          );
        })}
      </g>
      <line
        x1="0"
        y1="619"
        x2="1000"
        y2="619"
        stroke="var(--color-accent)"
        strokeOpacity="0.35"
      />
    </svg>
  );
}
