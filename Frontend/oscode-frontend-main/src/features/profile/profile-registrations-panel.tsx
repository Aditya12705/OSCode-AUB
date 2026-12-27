"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, LoaderCircle, RotateCcw } from "lucide-react";
import type { ProfileRegistrationItem } from "@/lib/api/profile-events";
import { cancelMyEventRegistration } from "@/lib/api/registrations";
import { ApiError } from "@/lib/api/client";
import { eventDateParts, formatEventTime, getEventDisplayStatus } from "@/features/events/event-presentation";
import { useNowMs } from "@/lib/use-now";

function DateBlock({ value }: { value: string }) {
  const parts = eventDateParts(value);
  if (!parts) return null;
  return (
    <div className="w-16 shrink-0">
      <span
        className="block text-[2.2rem] leading-none font-light text-[var(--color-text)]"
        style={{ fontFamily: "var(--font-serif)" }}
      >
        {parts.day}
      </span>
      <span className="mt-1 block font-mono text-[0.56rem] tracking-[0.12em] text-[var(--color-muted)] uppercase">
        {parts.month} · {parts.weekday}
      </span>
    </div>
  );
}

function StatusChip({ label, tone = "muted" }: { label: string; tone?: "muted" | "cyan" | "coral" }) {
  const colors =
    tone === "coral"
      ? "border-[var(--color-danger)]/40 text-[var(--color-danger)]"
      : tone === "cyan"
        ? "border-[var(--color-accent)]/40 text-[var(--color-accent)]"
        : "border-[var(--color-border)] text-[var(--color-muted)]";
  return (
    <span className={`inline-flex border px-2 py-0.5 font-mono text-[0.56rem] tracking-[0.14em] uppercase ${colors}`}>
      {label}
    </span>
  );
}

function EventRow({
  item,
  nowMs,
  onCancel,
  cancelling,
  cancelError,
  previewMode,
}: {
  item: ProfileRegistrationItem;
  nowMs: number;
  onCancel?: (eventId: number) => void;
  cancelling?: boolean;
  cancelError?: string | null;
  previewMode?: boolean;
}) {
  const status = getEventDisplayStatus(item.event, nowMs);
  const isCancelledEvent = status === "Cancelled";
  return (
    <article className="border-b border-[var(--color-border)] py-4 last:border-b-0">
      <div className="flex items-start gap-4">
        <DateBlock value={item.event.startAt} />
        <div className="min-w-0 flex-1">
          <Link
            href={`/events/${item.event.eventId}`}
            className="block text-lg leading-snug font-light text-[var(--color-text)] transition-colors hover:text-[var(--color-accent)]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            {item.event.title}
          </Link>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--color-muted)]">
            <span>{formatEventTime(item.event.startAt)}</span>
            <span>{item.event.venue}</span>
          </p>
          {isCancelledEvent && (
            <p className="mt-1 font-mono text-[0.56rem] tracking-[0.16em] text-[var(--color-danger)] uppercase">
              Cancelled
            </p>
          )}
        </div>
      </div>
      {onCancel && !isCancelledEvent && (
        <div className="mt-3 pl-20">
          <button
            type="button"
            disabled={cancelling}
            onClick={() => onCancel(item.event.eventId)}
            className="inline-flex min-h-9 items-center gap-1.5 border border-[var(--color-border)] px-3 text-[0.56rem] font-semibold tracking-[0.16em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-danger)] hover:text-[var(--color-danger)] disabled:opacity-50"
          >
            {cancelling && <LoaderCircle size={12} className="animate-spin" />}
            {cancelling ? "Cancelling…" : previewMode ? "Cancel (demo)" : "Cancel registration"}
          </button>
          {cancelError && (
            <p role="alert" className="mt-2 text-xs text-[var(--color-danger)]">{cancelError}</p>
          )}
        </div>
      )}
    </article>
  );
}

export function ProfileRegistrationsPanel({
  upcoming,
  past,
  loading,
  error,
  failedCount = 0,
  onRetry,
  onCancelled,
  onCancellationUnsupported,
  previewMode = false,
}: {
  upcoming: ProfileRegistrationItem[];
  past: ProfileRegistrationItem[];
  loading: boolean;
  error: string | null;
  failedCount?: number;
  onRetry?: () => void;
  onCancelled?: (eventId: number) => void;
  onCancellationUnsupported?: () => void;
  previewMode?: boolean;
}) {
  const nowMs = useNowMs(30000);
  const effectiveNow = nowMs ?? 0;
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [cancelError, setCancelError] = useState<{ id: number; message: string } | null>(null);
  const [cancelUnsupported, setCancelUnsupported] = useState(false);

  async function cancel(eventId: number) {
    if (previewMode) {
      onCancelled?.(eventId);
      return;
    }
    const target = upcoming.find((item) => item.event.eventId === eventId);
    if (!target) return;
    if (!window.confirm(`Cancel your registration for “${target.event.title}”?`)) return;
    setCancellingId(eventId);
    setCancelError(null);
    try {
      await cancelMyEventRegistration(eventId);
      onCancelled?.(eventId);
    } catch (reason) {
      if (
        reason instanceof ApiError &&
        [404, 405, 501].includes(reason.status)
      ) {
        setCancelUnsupported(true);
        onCancellationUnsupported?.();
      } else {
        setCancelError({
          id: eventId,
          message:
            reason instanceof Error
              ? reason.message
              : "Your registration could not be cancelled.",
        });
      }
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <section
      aria-label="Your events"
      className="mt-12 border-t border-[var(--color-border)] pt-8 sm:mt-14"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[0.62rem] tracking-[0.18em] text-[var(--color-accent)] uppercase">
            Your events
          </p>
          <h2
            className="mt-2 text-[clamp(2rem,1.5rem+2vw,3.2rem)] leading-none font-light text-[var(--color-text)]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Registrations
          </h2>
        </div>
        <Link
          href="/events"
          className="inline-flex min-h-10 items-center gap-2 border border-[var(--color-border)] px-4 text-[0.6rem] font-semibold tracking-[0.16em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
        >
          All events <ArrowUpRight size={14} aria-hidden />
        </Link>
      </div>

      {error && (
        <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-[var(--color-danger)]/40 p-4 text-sm text-[var(--color-text)]">
          <span>{error}</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-accent)] underline underline-offset-4"
            >
              <RotateCcw size={13} aria-hidden /> Try again
            </button>
          )}
        </div>
      )}
      {failedCount > 0 && !error && (
        <p role="status" className="mt-4 border border-[var(--color-border)] p-3 text-xs text-[var(--color-muted)]">
          Some registrations could not be loaded right now.
        </p>
      )}
      {cancelUnsupported && (
        <p role="status" className="mt-4 border border-[var(--color-border)] p-3 text-xs text-[var(--color-muted)]">
          Cancelling registrations online isn’t available yet.
        </p>
      )}

      {loading ? (
        <div role="status" className="mt-8 grid gap-8 lg:grid-cols-2">
          {[0, 1].map((column) => (
            <div key={column} className="animate-pulse space-y-4">
              <div className="h-3 w-32 bg-[var(--color-accent-soft)]" />
              <div className="h-20 border border-[var(--color-border)] bg-[var(--color-surface)]" />
              <div className="h-20 border border-[var(--color-border)] bg-[var(--color-surface)]" />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <h3 className="flex items-center gap-2 font-mono text-[0.6rem] tracking-[0.16em] text-[var(--color-muted)] uppercase">
              <CalendarDays size={14} aria-hidden /> Upcoming registrations
            </h3>
            {upcoming.length === 0 ? (
              <div className="mt-3 border border-[var(--color-border)] p-5">
                <p className="text-sm text-[var(--color-muted)]">
                  No upcoming registrations. Open an event to reserve a seat.
                </p>
                <Link
                  href="/events"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-accent)] underline underline-offset-4"
                >
                  Browse events <ArrowUpRight size={13} aria-hidden />
                </Link>
              </div>
            ) : (
              <div className="mt-3 border-t border-[var(--color-border)]">
                {upcoming.map((item) => (
                  <EventRow
                    key={item.event.eventId}
                    item={item}
                    nowMs={effectiveNow}
                    onCancel={cancelUnsupported ? undefined : cancel}
                    cancelling={cancellingId === item.event.eventId}
                    cancelError={
                      cancelError?.id === item.event.eventId
                        ? cancelError.message
                        : null
                    }
                    previewMode={previewMode}
                  />
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="font-mono text-[0.6rem] tracking-[0.16em] text-[var(--color-muted)] uppercase">
              Past events
            </h3>
            {past.length === 0 ? (
              <div className="mt-3 border border-[var(--color-border)] p-5">
                <p className="text-sm text-[var(--color-muted)]">
                  Past sessions you registered for will appear here with
                  attendance.
                </p>
              </div>
            ) : (
              <div className="mt-3 border-t border-[var(--color-border)]">
                {past.map((item) => (
                  <article key={item.event.eventId} className="border-b border-[var(--color-border)] py-4">
                    <div className="flex items-start gap-4">
                      <DateBlock value={item.event.startAt} />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/events/${item.event.eventId}`}
                          className="block text-lg leading-snug font-light text-[var(--color-text)] transition-colors hover:text-[var(--color-accent)]"
                          style={{ fontFamily: "var(--font-serif)" }}
                        >
                          {item.event.title}
                        </Link>
                        <p className="mt-1 text-xs text-[var(--color-muted)]">
                          {formatEventTime(item.event.startAt)} · {item.event.venue}
                        </p>
                        <span className="mt-2 inline-block">
                          {item.event.status === "CANCELLED" ? (
                            <StatusChip label="Cancelled" tone="coral" />
                          ) : item.attended === true ? (
                            <StatusChip label="Attended" tone="cyan" />
                          ) : item.attended === false || item.attended === null ? (
                            <StatusChip label="Registered, not attended" />
                          ) : null}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
