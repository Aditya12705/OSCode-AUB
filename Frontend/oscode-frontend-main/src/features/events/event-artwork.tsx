import { redesignPalette } from "@/lib/tokens";

/**
 * Architectural git-graph & keyhole artwork used when an event has no banner.
 * Uses the locked OSCode palette only (no purple gradients or blobs).
 */
export function EventArtwork({
  eventId,
  className = "",
}: {
  eventId: number;
  className?: string;
}) {
  const v = Math.abs(eventId) % 4;
  return (
    <svg
      aria-hidden
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      className={`absolute inset-0 size-full ${className}`}
    >
      <rect width="400" height="300" fill={redesignPalette.void} />
      {/* Subtle drafting grid */}
      <g stroke={redesignPalette.hairlineDark} strokeWidth="1">
        <line x1="80" y1="0" x2="80" y2="300" />
        <line x1="160" y1="0" x2="160" y2="300" />
        <line x1="240" y1="0" x2="240" y2="300" />
        <line x1="320" y1="0" x2="320" y2="300" />
        <line x1="0" y1="75" x2="400" y2="75" />
        <line x1="0" y1="150" x2="400" y2="150" />
        <line x1="0" y1="225" x2="400" y2="225" />
      </g>

      {v === 0 && (
        <>
          <path
            d="M80 0 V300 M80 150 C140 150 160 90 240 90 H400"
            fill="none"
            stroke={redesignPalette.cyan}
            strokeWidth="2.5"
          />
          <circle cx="80" cy="150" r="8" fill={redesignPalette.cyan} />
          <circle
            cx="240"
            cy="90"
            r="10"
            fill={redesignPalette.void}
            stroke={redesignPalette.action}
            strokeWidth="3"
          />
          <circle
            cx="290"
            cy="190"
            r="54"
            fill="none"
            stroke={redesignPalette.cyan}
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />
        </>
      )}

      {v === 1 && (
        <>
          <circle
            cx="200"
            cy="150"
            r="86"
            fill="none"
            stroke={redesignPalette.cyan}
            strokeWidth="2"
          />
          <circle
            cx="200"
            cy="150"
            r="52"
            fill="none"
            stroke={redesignPalette.paper}
            strokeOpacity="0.35"
            strokeDasharray="4 6"
            strokeWidth="1.5"
          />
          <line
            x1="0"
            y1="150"
            x2="400"
            y2="150"
            stroke={redesignPalette.cyan}
            strokeOpacity="0.4"
            strokeWidth="1.5"
          />
          <circle cx="200" cy="150" r="10" fill={redesignPalette.action} />
        </>
      )}

      {v === 2 && (
        <>
          <path
            d="M0 225 H160 L220 150 H400 M160 225 L220 75 H400"
            fill="none"
            stroke={redesignPalette.cyan}
            strokeWidth="2.5"
          />
          <circle cx="160" cy="225" r="8" fill={redesignPalette.cyan} />
          <circle cx="220" cy="150" r="8" fill={redesignPalette.paper} />
          <circle cx="220" cy="75" r="8" fill={redesignPalette.action} />
        </>
      )}

      {v === 3 && (
        <>
          <rect
            x="60"
            y="55"
            width="280"
            height="190"
            rx="8"
            fill={redesignPalette.surface}
            stroke={redesignPalette.cyan}
            strokeOpacity="0.5"
            strokeWidth="1.5"
          />
          <line
            x1="60"
            y1="95"
            x2="340"
            y2="95"
            stroke={redesignPalette.hairlineDark}
            strokeWidth="1.5"
          />
          <circle cx="84" cy="75" r="5" fill={redesignPalette.cyan} />
          <circle cx="104" cy="75" r="5" fill={redesignPalette.action} />
          <path
            d="M100 170 H200 L240 135 H300"
            fill="none"
            stroke={redesignPalette.cyan}
            strokeWidth="2.5"
          />
          <circle cx="200" cy="170" r="7" fill={redesignPalette.cyan} />
          <circle cx="240" cy="135" r="7" fill={redesignPalette.action} />
        </>
      )}
    </svg>
  );
}
