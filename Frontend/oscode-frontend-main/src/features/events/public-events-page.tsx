"use client";

import { useEffect, useState, ViewTransition } from "react";
import Link from "next/link";
import { QuizInvite } from "@/features/quiz/live";
import { ArrowDown, ArrowUpRight, LoaderCircle, RotateCcw } from "lucide-react";
import { Footer } from "@/components/footer";
import { Flashlight } from "@/components/motion/flashlight";
import { InteractiveBackground } from "@/components/interactive-background";
import { Reveal } from "@/components/motion/reveal";
import type { EventPage, OsCodeEvent } from "@/lib/api/event-types";
import { getPublicEvents } from "@/lib/api/events";
import { isDemoMode } from "@/lib/demo-events";
import { useNowMs } from "@/lib/use-now";
import { EventLogoArtwork } from "./event-logo-artwork";
import { EventImage, resolveEventImageUrl } from "./event-image";
import { EventCountdown } from "./event-countdown";
import {
  eventDateParts,
  eventDisplayStatusDot,
  formatEventTime,
  getEventDisplayStatus,
} from "./event-presentation";

function isUpcoming(event: OsCodeEvent, nowMs: number) {
  if (event.status === "COMPLETED" || event.status === "CANCELLED") return false;
  const end = Date.parse(event.endAt);
  return Number.isFinite(end) ? end >= nowMs : false;
}

function EventStatus({ event, nowMs }: { event: OsCodeEvent; nowMs: number }) {
  const status = getEventDisplayStatus(event, nowMs);
  return (
    <span className="inline-flex items-center gap-2 font-mono text-[0.62rem] tracking-[0.16em] text-[var(--color-muted)] uppercase">
      <span
        aria-hidden
        className={`size-1.5 rounded-full ${eventDisplayStatusDot(status)}`}
      />
      {status}
    </span>
  );
}

function CoverArtwork({
  event,
  className = "",
}: {
  event: OsCodeEvent;
  className?: string;
}) {
  const banner = [...(event.images ?? []), event.bannerUrl]
    .map((value) => resolveEventImageUrl(value))
    .find((value): value is string => Boolean(value));
  return (
    <div className={`relative overflow-hidden border border-[var(--color-border)] bg-[var(--color-background)] ${className}`}>
      {banner ? (
        <EventImage
          src={banner}
          alt=""
          fallback={<EventLogoArtwork eventId={event.eventId} />}
          className="object-cover"
        />
      ) : (
        <EventLogoArtwork eventId={event.eventId} />
      )}
    </div>
  );
}

function LeadEvent({ event, nowMs }: { event: OsCodeEvent; nowMs: number }) {
  const parts = eventDateParts(event.startAt);
  const year = Number.isFinite(Date.parse(event.startAt))
    ? new Date(event.startAt).getFullYear()
    : null;
  const status = getEventDisplayStatus(event, nowMs);
  return (
    <Reveal>
      <section
        aria-label="Next event"
        className="grid gap-8 border-b border-[var(--color-border)] py-8 sm:py-10 lg:grid-cols-12 lg:items-end lg:gap-10"
      >
        <div className="lg:col-span-3">
          <p className="font-mono text-[0.62rem] tracking-[0.18em] text-[var(--color-accent)] uppercase">
            Next event
          </p>
          {parts && (
            <div className="mt-3 flex items-start gap-4">
              <span
                className="text-[clamp(4.5rem,8vw,8rem)] leading-[0.72] font-light text-[var(--color-text)]"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                {parts.day}
              </span>
              <span className="pt-2 font-mono text-[0.66rem] leading-relaxed tracking-[0.14em] text-[var(--color-muted)] uppercase">
                {parts.month}
                <br />
                {parts.weekday}
                {year && (
                  <>
                    <br />
                    {year}
                  </>
                )}
              </span>
            </div>
          )}
          <span className="mt-7 inline-flex items-center gap-2 font-mono text-[0.6rem] tracking-[0.16em] text-[var(--color-muted)] uppercase">
            <span
              aria-hidden
              className={`size-1.5 rounded-full ${eventDisplayStatusDot(status)}`}
            />
            {status}
          </span>
        </div>

        <div className="min-w-0 lg:col-span-5">
          <Link href={`/events/${event.eventId}`} className="group block">
            <ViewTransition name={`event-title-${event.eventId}`}>
              <h2
                className="max-w-[22ch] text-[clamp(1.9rem,1.3rem+2.4vw,3.4rem)] leading-[0.98] font-light text-[var(--color-text)] [text-wrap:balance] transition-colors group-hover:text-[var(--color-accent)]"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                {event.title}
              </h2>
            </ViewTransition>
          </Link>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[var(--color-muted)]">
            <span>
              {formatEventTime(event.startAt)} – {formatEventTime(event.endAt)}
            </span>
            <span>{event.venue}</span>
          </div>
          {status !== "Cancelled" && status !== "Past" && (
            <EventCountdown
              startAt={event.startAt}
              endAt={event.endAt}
              className="mt-3 block text-xs tracking-[0.1em] text-[var(--color-muted)] uppercase"
            />
          )}
          <Link
            href={`/events/${event.eventId}`}
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-[var(--color-text)] bg-[var(--color-text)] px-5 text-[0.64rem] font-semibold tracking-[0.2em] text-[var(--color-background)] uppercase transition-colors hover:bg-[var(--color-text)]"
          >
            View event <ArrowUpRight size={14} aria-hidden />
          </Link>
        </div>

        <div className="lg:col-span-4">
          <Link
            href={`/events/${event.eventId}`}
            aria-label={`Open ${event.title}`}
            className="block"
          >
            <CoverArtwork
              event={event}
              className="aspect-[4/3] w-full transition-opacity hover:opacity-90 lg:ml-auto lg:max-w-[21rem]"
            />
          </Link>
        </div>
      </section>
    </Reveal>
  );
}

function UpcomingRow({
  event,
  nowMs,
  index,
}: {
  event: OsCodeEvent;
  nowMs: number;
  index: number;
}) {
  const parts = eventDateParts(event.startAt);
  return (
    <Reveal delay={index * 60} direction="up">
      <Link
        href={`/events/${event.eventId}`}
        className="group grid grid-cols-[4.75rem_minmax(0,1fr)] gap-x-5 gap-y-2 border-b border-[var(--color-border)] py-6 transition-colors hover:bg-[var(--color-text)]/[0.02] sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:items-center sm:gap-8"
      >
        <div className="flex items-baseline gap-2 sm:block">
          <span
            className="text-[2.6rem] leading-none font-light text-[var(--color-text)] sm:text-[4rem]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            {parts?.day}
          </span>
          <span className="font-mono text-[0.6rem] tracking-[0.12em] text-[var(--color-muted)] uppercase sm:mt-2 sm:block">
            {parts?.month} {parts?.weekday}
          </span>
        </div>

        <div className="min-w-0">
          <ViewTransition name={`event-title-${event.eventId}`}>
            <h3
              className="text-[clamp(1.4rem,1.05rem+1.1vw,2.1rem)] leading-[1.05] font-light text-[var(--color-text)] transition-colors group-hover:text-[var(--color-accent)]"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              {event.title}
            </h3>
          </ViewTransition>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--color-muted)]">
            <span>{formatEventTime(event.startAt)}</span>
            <span>{event.venue}</span>
          </p>
        </div>

        <div className="col-start-2 flex items-center justify-between gap-4 sm:col-start-auto sm:justify-end">
          <EventStatus event={event} nowMs={nowMs} />
          <ArrowUpRight
            size={16}
            aria-hidden
            className="text-[var(--color-muted)] transition-colors group-hover:text-[var(--color-accent)]"
          />
        </div>
      </Link>
    </Reveal>
  );
}

function EventsSkeleton() {
  return (
    <div aria-hidden className="animate-pulse">
      <div className="grid gap-8 border-b border-[var(--color-border)] py-8 sm:py-10 lg:grid-cols-12 lg:items-end lg:gap-10">
        <div className="lg:col-span-3">
          <div className="h-3 w-20 bg-[var(--color-accent-soft)]" />
          <div className="mt-5 h-24 w-32 bg-[var(--color-accent-soft)]" />
        </div>
        <div className="lg:col-span-5">
          <div className="h-10 w-3/4 bg-[var(--color-accent-soft)]" />
          <div className="mt-4 h-4 w-56 bg-[var(--color-accent-soft)]" />
          <div className="mt-5 h-11 w-36 bg-[var(--color-accent-soft)]" />
        </div>
        <div className="aspect-[4/3] w-full border border-[var(--color-border)] bg-[var(--color-surface)] lg:col-span-4 lg:ml-auto lg:max-w-[21rem]" />
      </div>
      <div className="mt-10 space-y-6">
        {[0, 1, 2].map((index) => (
          <div key={index} className="flex items-center gap-6 border-b border-[var(--color-border)] pb-6">
            <div className="h-16 w-20 bg-[var(--color-accent-soft)]" />
            <div className="flex-1">
              <div className="h-6 w-2/3 bg-[var(--color-accent-soft)]" />
              <div className="mt-3 h-3 w-40 bg-[var(--color-accent-soft)]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PublicEventsPage() {
  const [events, setEvents] = useState<OsCodeEvent[]>([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageInfo, setPageInfo] = useState<EventPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const nowMs = useNowMs(1000);
  const effectiveNow = nowMs ?? 0;
  const demo = isDemoMode();

  useEffect(() => {
    let active = true;
    void getPublicEvents(pageIndex)
      .then((result) => {
        if (!active) return;
        setEvents((current) => {
          if (pageIndex === 0) return result.content;
          const incomingIds = new Set(result.content.map((event) => event.eventId));
          return [
            ...current.filter((event) => !incomingIds.has(event.eventId)),
            ...result.content,
          ];
        });
        setPageInfo(result);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (active)
          setError(
            cause instanceof Error ? cause.message : "Events could not be loaded.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pageIndex, reloadKey]);

  function retry() {
    setLoading(true);
    setError(null);
    setReloadKey((current) => current + 1);
  }

  const sorted = [...events].sort(
    (a, b) => Date.parse(a.startAt) - Date.parse(b.startAt),
  );
  const upcoming = sorted.filter((event) => isUpcoming(event, effectiveNow));
  const lead = upcoming[0];
  const otherUpcoming = upcoming.slice(1);
  return (
    <>
      <main id="main" className="mobile-light relative isolate overflow-x-clip bg-[var(--color-background)] text-[var(--color-text)]">
        <InteractiveBackground />
        <Flashlight className="z-0" />
        <div className="relative z-10 mx-auto max-w-[84rem] px-4 pt-28 pb-20 sm:px-10 sm:pt-32 sm:pb-28">
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[var(--color-border)] pb-7">
            <div>
              <p className="font-mono text-[0.62rem] tracking-[0.18em] text-[var(--color-accent)] uppercase">
                events
              </p>
              <h1
                className="mt-3 text-[clamp(3rem,2rem+4.5vw,6rem)] leading-[0.9] font-light text-[var(--color-text)]"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                Events
              </h1>
              <QuizInvite />
            </div>
            <p className="max-w-[24rem] text-sm leading-relaxed text-[var(--color-muted)]">
              Workshops, build nights and chapter sessions at Amity University
              Bengaluru.
            </p>
          </div>

          {demo && (
            <p className="mt-6 border border-[var(--color-accent)]/25 px-4 py-3 font-mono text-[0.62rem] leading-relaxed tracking-[0.08em] text-[var(--color-accent)] uppercase">
              Demo preview · local only · nothing is saved
            </p>
          )}

          {loading && events.length === 0 && !error && (
            <div role="status" aria-label="Loading events" className="mt-8">
              <EventsSkeleton />
            </div>
          )}

          {!loading && error && (
            <div role="alert" className="mt-10 border border-[var(--color-danger)]/40 p-6 sm:p-8">
              <p
                className="text-2xl font-light text-[var(--color-text)]"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                Events couldn’t be loaded.
              </p>
              <p className="mt-2 max-w-xl text-sm text-[var(--color-muted)]">
                The events service did not respond. Try again in a moment.
              </p>
              <button
                type="button"
                onClick={retry}
                className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-[var(--color-text)] bg-[var(--color-text)] px-5 text-[0.62rem] font-semibold tracking-[0.2em] text-[var(--color-background)] uppercase transition-colors hover:bg-[var(--color-text)]"
              >
                <RotateCcw size={14} aria-hidden /> Try again
              </button>
            </div>
          )}

          {!loading && !error && events.length === 0 && (
            <div className="border-b border-[var(--color-border)] py-20 text-center">
              <p className="font-mono text-[0.62rem] tracking-[0.18em] text-[var(--color-accent)] uppercase">
                Calendar
              </p>
              <h2
                className="mx-auto mt-4 max-w-[16ch] text-[clamp(2.4rem,1.7rem+3vw,4.5rem)] leading-[0.98] font-light text-[var(--color-text)]"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                Nothing on the calendar yet.
              </h2>
              <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[var(--color-muted)]">
                When the chapter publishes its first session, it will appear
                here. In the meantime, join the community.
              </p>
              <Link
                href="/join"
                className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-[var(--color-text)] bg-[var(--color-text)] px-5 text-[0.62rem] font-semibold tracking-[0.2em] text-[var(--color-background)] uppercase"
              >
                Join OSCode <ArrowUpRight size={14} aria-hidden />
              </Link>
            </div>
          )}

          {!error && events.length > 0 && (
            <>
              {lead ? (
                <LeadEvent event={lead} nowMs={effectiveNow} />
              ) : (
                <section className="border-b border-[var(--color-border)] py-10">
                  <p className="font-mono text-[0.62rem] tracking-[0.18em] text-[var(--color-accent)] uppercase">
                    Upcoming
                  </p>
                  <p className="mt-3 text-sm text-[var(--color-muted)]">
                    No upcoming events are published right now.{" "}
                    <Link href="/join" className="text-[var(--color-text)] underline underline-offset-4">
                      Join OSCode
                    </Link>{" "}
                    to hear first.
                  </p>
                </section>
              )}

              {otherUpcoming.length > 0 && (
                <section className="mt-10 sm:mt-14" aria-label="More upcoming events">
                  <h2 className="font-mono text-[0.62rem] tracking-[0.18em] text-[var(--color-accent)] uppercase">
                    Also coming up
                  </h2>
                  <div className="mt-4 border-t border-[var(--color-border)]">
                    {otherUpcoming.map((event, index) => (
                      <UpcomingRow
                        key={event.eventId}
                        event={event}
                        nowMs={effectiveNow}
                        index={index}
                      />
                    ))}
                  </div>
                </section>
              )}

              {pageInfo && !pageInfo.last && (
                <div className="mt-10 flex justify-center">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setLoading(true);
                      setPageIndex((current) => current + 1);
                    }}
                    className="inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-[var(--color-border)] px-5 text-[0.62rem] font-semibold tracking-[0.2em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-text)] disabled:opacity-50"
                  >
                    {loading ? (
                      <LoaderCircle size={15} className="animate-spin" />
                    ) : (
                      <ArrowDown size={15} />
                    )}
                    Load more events
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
