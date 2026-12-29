import type { EventStatus, OsCodeEvent } from "@/lib/api/event-types";

type RegistrationEvent = Pick<
  OsCodeEvent,
  | "status"
  | "registrationDeadline"
  | "registrationOverride"
  | "capacity"
  | "total_registered"
  | "walkIn"
>;

/**
 * Registration is open only while the event is published, the deadline has not
 * passed, and (when a capacity is set) seats remain.
 */
export function isRegistrationOpen(
  event: RegistrationEvent,
  nowMs: number,
): boolean {
  if (event.walkIn || event.status !== "PUBLISHED") return false;
  const deadline = Date.parse(event.registrationDeadline);
  const override = event.registrationOverride === true;
  if (!override && (!Number.isFinite(deadline) || deadline < nowMs)) return false;
  if (
    typeof event.capacity === "number" &&
    typeof event.total_registered === "number" &&
    event.total_registered >= event.capacity
  ) {
    return false;
  }
  return true;
}

export function formatEventDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function eventStatusLabel(status: EventStatus) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

/** Handles responses from backend deployments that do not yet include this count. */
export function registeredCountLabel(value: number | null | undefined) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return "Registration count unavailable";
  }
  return `${new Intl.NumberFormat("en-IN").format(value)} registered`;
}

export function eventDateParts(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return {
    day: new Intl.DateTimeFormat("en-IN", { day: "numeric" }).format(date),
    month: new Intl.DateTimeFormat("en-IN", { month: "short" }).format(date),
    weekday: new Intl.DateTimeFormat("en-IN", { weekday: "short" }).format(date),
  };
}

export function formatEventTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatEventDay(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/** Dot colour used by status chips (kept in one place so list and detail agree). */
export function eventStatusDot(status: EventStatus) {
  switch (status) {
    case "UPCOMING":
      return "bg-[var(--color-text)]";
    case "PUBLISHED":
      return "bg-cyan";
    case "COMPLETED":
      return "bg-[var(--color-background)]";
    case "CANCELLED":
      return "bg-hazard";
    default:
      return "bg-muted-dark";
  }
}

export function formatEventDateShort(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export type EventDisplayStatus =
  | "QR check-in"
  | "Registration open"
  | "Full"
  | "Closed"
  | "Cancelled"
  | "Past";

/** Reader-facing status label used on event pages. */
export function getEventDisplayStatus(
  event: RegistrationEvent & { startAt: string; endAt: string },
  nowMs: number,
): EventDisplayStatus {
  const end = Date.parse(event.endAt);
  if (event.status === "CANCELLED") return "Cancelled";
  if (event.status === "COMPLETED") return "Past";
  const full =
    typeof event.capacity === "number" &&
    typeof event.total_registered === "number" &&
    event.total_registered >= event.capacity;
  // The admin controls registration: the deadline may fall after the event
  // starts (or ends), and an admin override keeps it open until they close it.
  const deadline = Date.parse(event.registrationDeadline);
  const override = event.registrationOverride === true;
  if (
    event.status === "PUBLISHED" &&
    !event.walkIn &&
    (override || (Number.isFinite(deadline) && deadline >= nowMs))
  ) {
    return full ? "Full" : "Registration open";
  }
  if (Number.isFinite(end) && end < nowMs) return "Past";
  if (event.status !== "PUBLISHED") return "Closed";
  if (event.walkIn) return "QR check-in";
  if (full) return "Full";
  return "Closed";
}

export function eventDisplayStatusDot(status: EventDisplayStatus) {
  switch (status) {
    case "Registration open":
      return "bg-[var(--color-accent)]";
    case "Full":
    case "Cancelled":
      return "bg-[var(--color-danger)]";
    default:
      return "bg-[var(--color-muted)]";
  }
}
