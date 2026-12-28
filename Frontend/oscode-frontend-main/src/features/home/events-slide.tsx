"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";
import { getPublicEvents } from "@/lib/api/events";
import type { OsCodeEvent } from "@/lib/api/event-types";
import {
  eventDateParts,
  eventDisplayStatusDot,
  formatEventTime,
  getEventDisplayStatus,
} from "@/features/events/event-presentation";
import { EventCountdown } from "@/features/events/event-countdown";
import { EventImage, resolveEventImageUrl } from "@/features/events/event-image";
import { EventLogoArtwork } from "@/features/events/event-logo-artwork";
import { useNowMs } from "@/lib/use-now";

function pickNextEvent(events: OsCodeEvent[], nowMs: number): OsCodeEvent | null {
  const future = events
    .filter((event) => event.status !== "COMPLETED" && event.status !== "CANCELLED")
    .filter((event) => {
      const end = Date.parse(event.endAt);
      return Number.isFinite(end) ? end >= nowMs : false;
    })
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
  return future[0] ?? null;
}

export function EventsSlide() {
  const [nextEvent, setNextEvent] = useState<OsCodeEvent | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nowMs = useNowMs(30000);
  const effectiveNow = nowMs ?? 0;

  useEffect(() => {
    let active = true;
    void getPublicEvents(0, 50)
      .then((page) => {
        if (!active) return;
        const now = Date.now();
        setNextEvent(pickNextEvent(page.content, now));
        setError(null);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(
          cause instanceof Error
            ? cause.message
            : "Live events could not be reached right now.",
        );
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const nextParts = nextEvent ? eventDateParts(nextEvent.startAt) : null;
  const nextYear =
    nextEvent && Number.isFinite(Date.parse(nextEvent.startAt))
      ? new Date(nextEvent.startAt).getFullYear()
      : null;
  const nextStatus = nextEvent
    ? getEventDisplayStatus(nextEvent, effectiveNow)
    : null;

  return (
    <section
      id="events-slide"
      aria-label="Events"
      className="home-slide mobile-light relative flex w-full flex-col justify-center overflow-hidden bg-[var(--color-background)] py-10 text-[var(--color-text)] sm:min-h-[100svh] sm:py-20"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb, var(--color-accent)_6%,transparent),transparent_52%)]"
      />

      <div className="relative mx-auto flex w-full max-w-[84rem] flex-1 flex-col justify-center px-4 sm:px-10">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-5 border-b border-[var(--color-border)] pb-5">
            <div>
              <p className="font-mono text-[0.64rem] font-semibold tracking-[0.22em] text-[var(--color-accent)] uppercase">
                OSCode calendar
              </p>
              <h2
                className="mt-2 text-[clamp(3.1rem,2.2rem+4.4vw,5.4rem)] leading-[0.92] font-semibold text-[var(--color-text)] [text-wrap:balance]"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                Events
              </h2>
            </div>
            <p className="hidden max-w-[22rem] pb-1 text-sm leading-relaxed text-[var(--color-muted)] lg:block">
              Workshops, build nights and chapter sessions at Amity University
              Bengaluru.
            </p>
            <Button href="/events" variant="ghost-dark">
              All events
            </Button>
          </div>
        </Reveal>

        <Reveal delay={80}>
          {!loaded && (
            <div
              role="status"
              aria-label="Loading next event"
              className="mt-7 grid animate-pulse gap-6 border-b border-[var(--color-border)] pb-8 lg:grid-cols-12"
            >
              <div className="h-24 w-32 bg-[var(--color-accent-soft)] lg:col-span-3" />
              <div className="space-y-4 lg:col-span-6">
                <div className="h-3 w-24 bg-[var(--color-accent-soft)]" />
                <div className="h-10 w-3/4 bg-[var(--color-accent-soft)]" />
                <div className="h-4 w-52 bg-[var(--color-accent-soft)]" />
              </div>
              <div className="aspect-[3/1] w-full max-w-[17rem] bg-[var(--color-surface)] lg:col-span-3 lg:ml-auto" />
            </div>
          )}

          {loaded && error && (
            <div
              role="alert"
              className="mt-7 flex flex-wrap items-center justify-between gap-4 border border-[var(--color-danger)]/40 bg-[var(--color-surface)] p-6"
            >
              <p className="text-sm text-[var(--color-muted)]">
                Live events could not be reached right now.
              </p>
              <Button href="/events" variant="ghost-dark" arrow={false}>
                Open events page
              </Button>
            </div>
          )}

          {loaded && !error && nextEvent && (
            <article className="mt-7 grid gap-6 border-b border-[var(--color-border)] pb-8 lg:grid-cols-12 lg:items-start lg:gap-10">
              <div className="lg:col-span-3">
                <p className="font-mono text-[0.62rem] tracking-[0.18em] text-[var(--color-accent)] uppercase">
                  Next event
                </p>
                {nextParts && (
                  <div className="mt-3 flex items-start gap-4">
                    <span
                      className="text-[clamp(4.5rem,8vw,8rem)] leading-[0.72] font-light text-[var(--color-text)]"
                      style={{ fontFamily: "var(--font-serif)" }}
                    >
                      {nextParts.day}
                    </span>
                    <span className="pt-2 font-mono text-[0.66rem] leading-relaxed tracking-[0.14em] text-[var(--color-muted)] uppercase">
                      {nextParts.month}
                      <br />
                      {nextParts.weekday}
                      {nextYear && (
                        <>
                          <br />
                          {nextYear}
                        </>
                      )}
                    </span>
                  </div>
                )}
                {nextStatus && (
                  <span className="mt-7 inline-flex items-center gap-2 font-mono text-[0.6rem] tracking-[0.16em] text-[var(--color-muted)] uppercase">
                    <span
                      aria-hidden
                      className={`size-1.5 rounded-full ${eventDisplayStatusDot(nextStatus)}`}
                    />
                    {nextStatus}
                  </span>
                )}
              </div>

              <div className="min-w-0 lg:col-span-5">
                <Link
                  href={`/events/${nextEvent.eventId}`}
                  className="group block"
                >
                  <h3
                    className="max-w-[22ch] text-[clamp(1.9rem,1.3rem+2.4vw,3.4rem)] leading-[0.98] font-light text-[var(--color-text)] [text-wrap:balance] transition-colors group-hover:text-[var(--color-accent)]"
                    style={{ fontFamily: "var(--font-serif)" }}
                  >
                    {nextEvent.title}
                  </h3>
                </Link>
                <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[var(--color-muted)]">
                  <span>
                    {formatEventTime(nextEvent.startAt)} –{" "}
                    {formatEventTime(nextEvent.endAt)}
                  </span>
                  <span>{nextEvent.venue}</span>
                </p>
                <EventCountdown
                  startAt={nextEvent.startAt}
                  endAt={nextEvent.endAt}
                  className="mt-3 block text-xs tracking-[0.1em] text-[var(--color-muted)] uppercase"
                />
                <div className="mt-5">
                  <Button href={`/events/${nextEvent.eventId}`}>
                    View event
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-4">
                <Link
                  href={`/events/${nextEvent.eventId}`}
                  className="relative block aspect-[3/1] w-full overflow-hidden border border-[var(--color-border)] bg-[var(--color-background)] transition-opacity hover:opacity-90 lg:ml-auto lg:max-w-[28rem]"
                >
                  <EventImage
                    src={resolveEventImageUrl(nextEvent.bannerUrl || nextEvent.images?.[0])}
                    alt={nextEvent.title}
                    className="object-contain"
                    fallback={<EventLogoArtwork eventId={nextEvent.eventId} />}
                  />
                </Link>
              </div>
            </article>
          )}

          {loaded && !error && !nextEvent && (
            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
              <p className="text-sm text-[var(--color-muted)]">
                No upcoming event is published right now.
              </p>
              <Button href="/events" variant="ghost-dark" arrow={false}>
                See events
              </Button>
            </div>
          )}
        </Reveal>

      </div>
    </section>
  );
}
