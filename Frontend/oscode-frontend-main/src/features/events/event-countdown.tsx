"use client";

import { useNowMs } from "@/lib/use-now";

function timeParts(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export function EventCountdown({
  startAt,
  endAt,
  className = "",
}: {
  startAt: string;
  endAt?: string;
  className?: string;
}) {
  const now = useNowMs(1000);
  const start = Date.parse(startAt);
  const end = endAt ? Date.parse(endAt) : NaN;
  if (!Number.isFinite(start)) return null;
  if (now === null) {
    return (
      <span className={className} aria-hidden>
        Starts in —
      </span>
    );
  }

  if (now >= start) {
    if (Number.isFinite(end) && now <= end) {
      return <span className={className}>Happening now</span>;
    }
    return null;
  }

  const { days, hours, minutes, seconds } = timeParts(start - now);
  const label = [
    days > 0 ? `${days}d` : "",
    `${hours}h`,
    `${minutes}m`,
    `${seconds}s`,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={className}>
      Starts in{" "}
      <span className="font-mono tabular-nums text-[var(--color-text)]">{label}</span>
    </span>
  );
}
