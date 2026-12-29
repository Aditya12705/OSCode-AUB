"use client";

import { useEffect, useState, ViewTransition } from "react";
import Link from "next/link";
import { QuizInvite } from "@/features/quiz/live";
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  MapPin,
  RotateCcw,
  Share2,
} from "lucide-react";
import { Footer } from "@/components/footer";
import { Flashlight } from "@/components/motion/flashlight";
import { InteractiveBackground } from "@/components/interactive-background";
import { Reveal } from "@/components/motion/reveal";
import type { EventHost, EventSpeaker, OsCodeEvent } from "@/lib/api/event-types";
import { getPublicEvent } from "@/lib/api/events";
import { EventImage, resolveEventImageUrl } from "./event-image";
import { EventLogoArtwork } from "./event-logo-artwork";
import { EventCountdown } from "./event-countdown";
import { EventRegistrationPanel } from "./event-registration-panel";
import { EventAttendanceCheckIn } from "./event-attendance-check-in";
import {
  eventDisplayStatusDot,
  formatEventDateShort,
  formatEventTime,
  getEventDisplayStatus,
} from "./event-presentation";
import { isDemoEventId, isDemoMode } from "@/lib/demo-events";
import { useNowMs } from "@/lib/use-now";

function icsDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function downloadCalendarInvite(event: OsCodeEvent) {
  const start = icsDate(event.startAt);
  const end = icsDate(event.endAt);
  if (!start || !end) return;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    `UID:oscode-${event.eventId}@oscode.co.in`,
    `DTSTAMP:${start}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${event.title.replace(/[\n,;]/g, " ")}`,
    `LOCATION:${event.venue.replace(/[\n,;]/g, " ")}`,
    `DESCRIPTION:${(event.description ?? "").replace(/\s+/g, " ").replace(/[\n,;]/g, " ")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const blob = new Blob([lines.join("\r\n")], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `oscode-event-${event.eventId}.ics`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function ActionButton({
  children,
  onClick,
  href,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
}) {
  const className =
    "inline-flex min-h-10 items-center gap-2 rounded-[2px] border border-[var(--color-border)] px-3.5 text-[0.6rem] font-semibold tracking-[0.16em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]";
  if (href) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} className={className}>
      {children}
    </button>
  );
}

function EventActions({
  event,
  status,
}: {
  event: OsCodeEvent;
  status: ReturnType<typeof getEventDisplayStatus>;
}) {
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const canCalendar =
    Boolean(icsDate(event.startAt) && icsDate(event.endAt)) &&
    status !== "Cancelled" &&
    status !== "Past";
  const venue = event.venue?.trim();

  async function shareOrCopy() {
    setCopied(false);
    setMessage(null);
    const url = window.location.href;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: event.title, url });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        return;
      }
      throw new Error("Clipboard unavailable");
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      try {
        const area = document.createElement("textarea");
        area.value = url;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
        setCopied(true);
      } catch {
        setMessage("Could not copy the link.");
      }
    }
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-2">
        {canCalendar && (
          <ActionButton onClick={() => downloadCalendarInvite(event)}>
            <CalendarPlus size={14} aria-hidden /> Add to calendar
          </ActionButton>
        )}
        {venue && (
          <ActionButton
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue)}`}
          >
            <MapPin size={14} aria-hidden /> Open in Maps
          </ActionButton>
        )}
        <ActionButton onClick={() => void shareOrCopy()}>
          {copied ? (
            <Check size={14} aria-hidden />
          ) : (
            <Share2 size={14} aria-hidden />
          )}
          {copied ? "Link copied" : "Share / copy link"}
        </ActionButton>
      </div>
      {message && (
        <p role="alert" className="mt-2 text-xs text-[var(--color-danger)]">
          {message}
        </p>
      )}
    </div>
  );
}

function SpeakerRow({ speaker }: { speaker: EventSpeaker }) {
  const image = resolveEventImageUrl(speaker.imageUrl);
  return (
    <div className="flex items-center gap-4 border-b border-[var(--color-border)] py-4 last:border-b-0">
      <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-full border border-[var(--color-border)] bg-[var(--color-surface)]">
        <EventImage
          src={image}
          alt=""
          fallback={
            <span
              className="text-lg font-light text-[var(--color-accent)]"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              {speaker.name.trim().charAt(0).toUpperCase()}
            </span>
          }
          className="object-cover"
        />
      </span>
      <div className="min-w-0">
        <p
          className="text-lg leading-tight font-light text-[var(--color-text)]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          {speaker.name}
        </p>
        <p className="mt-1 text-xs text-[var(--color-muted)]">
          {[speaker.designation, speaker.organisation].filter(Boolean).join(" · ")}
        </p>
      </div>
    </div>
  );
}

function HostRow({ host }: { host: EventHost }) {
  const image = resolveEventImageUrl(host.img_url);
  return (
    <span className="inline-flex items-center gap-2 border border-[var(--color-border)] px-3 py-1.5 text-xs text-[var(--color-text)]">
      <span className="relative grid size-5 place-items-center overflow-hidden rounded-full bg-[var(--color-surface)]">
        <EventImage
          src={image}
          alt=""
          fallback={<span className="text-[0.6rem] text-[var(--color-accent)]">O</span>}
          className="object-cover"
        />
      </span>
      {host.host_name}
    </span>
  );
}

function EventDetailSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden>
      <div className="h-4 w-28 bg-[var(--color-accent-soft)]" />
      <div className="mt-8 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="h-14 w-4/5 bg-[var(--color-accent-soft)]" />
          <div className="mt-6 h-14 w-full border-y border-[var(--color-border)]" />
          <div className="mt-8 aspect-[16/9] w-full border border-[var(--color-border)] bg-[var(--color-surface)]" />
          <div className="mt-8 h-4 w-full bg-[var(--color-accent-soft)]" />
          <div className="mt-3 h-4 w-3/4 bg-[var(--color-accent-soft)]" />
        </div>
        <div className="lg:col-span-5">
          <div className="h-72 border border-[var(--color-border)] bg-[var(--color-surface)]" />
        </div>
      </div>
    </div>
  );
}

export function PublicEventDetail({ eventId }: { eventId: number }) {
  const [event, setEvent] = useState<OsCodeEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const nowMs = useNowMs(30000);

  useEffect(() => {
    let active = true;
    void getPublicEvent(eventId)
      .then((result) => {
        if (!active) return;
        setEvent(result);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setEvent(null);
        setError(
          cause instanceof Error ? cause.message : "This event could not be found.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventId, reloadKey]);

  const status = event
    ? getEventDisplayStatus(event, nowMs ?? 0)
    : "Registration open";
  const description = event?.description?.trim();
  const galleryImages = event
    ? Array.from(
        new Set(
          [...(event.images ?? []), event.bannerUrl]
            .map((value) => resolveEventImageUrl(value))
            .filter((value): value is string => Boolean(value)),
        ),
      )
    : [];
  const hosts = Array.isArray(event?.hostedBy)
    ? event.hostedBy.filter(
        (host): host is EventHost =>
          Boolean(host && typeof host.host_name === "string"),
      )
    : [];

  function retryLoad() {
    setLoading(true);
    setError(null);
    setReloadKey((value) => value + 1);
  }

  function refreshEvent() {
    setReloadKey((value) => value + 1);
  }

  return (
    <>
      <main id="main" className="event-detail-main mobile-light relative isolate z-30 overflow-x-clip bg-[var(--color-background)] text-[var(--color-text)]">
        <InteractiveBackground />
        <Flashlight className="z-0" />
        <div className="relative z-10 mx-auto max-w-[84rem] px-4 pt-28 pb-28 sm:px-10 sm:pt-32 lg:pb-20">
          <Link
            href="/events"
            className="inline-flex min-h-10 items-center gap-2 rounded-[2px] border border-[var(--color-border)] px-3.5 text-[0.6rem] font-semibold tracking-[0.16em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-text)]"
          >
            <ArrowLeft size={14} aria-hidden /> All events
          </Link>

          {loading && (
            <div className="mt-8">
              <EventDetailSkeleton />
            </div>
          )}

          {!loading && error && (
            <div className="mt-10 max-w-2xl border border-[var(--color-danger)]/40 p-6 sm:p-8">
              <p
                className="text-3xl font-light text-[var(--color-text)]"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                This event couldn’t be loaded.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]">
                The event service did not respond. Please try again.
              </p>
              <button
                type="button"
                onClick={retryLoad}
                className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-[var(--color-text)] bg-[var(--color-text)] px-5 text-[0.62rem] font-semibold tracking-[0.18em] text-[var(--color-background)] uppercase"
              >
                <RotateCcw size={14} aria-hidden /> Try again
              </button>
            </div>
          )}

          {!loading && event && (
            <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-x-14 lg:gap-y-4">
              <div className="min-w-0 lg:col-span-7 lg:col-start-1 lg:row-start-1">
                <Reveal>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-2 border border-[var(--color-border)] px-2.5 py-1 font-mono text-[0.6rem] tracking-[0.14em] text-[var(--color-text)] uppercase">
                      <span
                        aria-hidden
                        className={`size-1.5 rounded-full ${eventDisplayStatusDot(status)}`}
                      />
                      {status}
                    </span>
                  </div>

                  <ViewTransition name={`event-title-${event.eventId}`}>
                    <h1
                      className="mt-4 max-w-[20ch] text-[clamp(2.6rem,1.8rem+4vw,5.2rem)] leading-[0.94] font-light text-[var(--color-text)] [text-wrap:balance]"
                      style={{ fontFamily: "var(--font-serif)" }}
                    >
                      {event.title}
                    </h1>
                  <QuizInvite />
                  </ViewTransition>

                  <div className="mt-5 grid gap-4 border-y border-[var(--color-border)] py-4 text-sm sm:grid-cols-3">
                    <div>
                      <p className="font-mono text-[0.58rem] tracking-[0.16em] text-[var(--color-muted)] uppercase">
                        Date
                      </p>
                      <p className="mt-1 text-[var(--color-text)]">
                        {formatEventDateShort(event.startAt)}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[0.58rem] tracking-[0.16em] text-[var(--color-muted)] uppercase">
                        Time
                      </p>
                      <p className="mt-1 text-[var(--color-text)]">
                        {formatEventTime(event.startAt)} –{" "}
                        {formatEventTime(event.endAt)}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[0.58rem] tracking-[0.16em] text-[var(--color-muted)] uppercase">
                        Venue
                      </p>
                      <p className="mt-1 text-[var(--color-text)]">{event.venue}</p>
                    </div>
                  </div>
                </Reveal>
              </div>

              <aside className="min-w-0 lg:col-span-5 lg:col-start-8 lg:row-span-3 lg:row-start-1">
                <div className="lg:sticky lg:top-28">
                  {event.walkIn ? (
                    <div className="rounded-2xl border border-[var(--color-border)] p-6">
                      <h2 className="text-2xl font-semibold">Attendance at the venue</h2>
                      <p className="my-4">No second registration needed. Complete your profile, then use your phone camera to scan the QR displayed in the auditorium.</p>
                      <Link className="font-semibold underline" href="/profile">Check my profile</Link>
                    </div>
                  ) : <EventRegistrationPanel
                    event={event}
                    onRegistrationChanged={refreshEvent}
                  />}
                  {isDemoMode() && isDemoEventId(event.eventId) && (
                    <p className="mt-3 font-mono text-[0.58rem] leading-relaxed tracking-[0.08em] text-[var(--color-muted)] uppercase">
                      Demo preview · local only
                    </p>
                  )}
                </div>
              </aside>

              <article className="min-w-0 lg:col-span-7 lg:col-start-1 lg:row-span-2 lg:row-start-2">
                <Reveal>
                  {status !== "Past" && status !== "Cancelled" && (
                    <EventCountdown
                      startAt={event.startAt}
                      endAt={event.endAt}
                      className="block text-xs tracking-[0.1em] text-[var(--color-muted)] uppercase"
                    />
                  )}

                  <EventActions event={event} status={status} />
                </Reveal>

                {description && (
                  <Reveal delay={80}>
                    <section className="mt-10">
                      <h2 className="font-mono text-[0.62rem] tracking-[0.16em] text-[var(--color-accent)] uppercase">
                        About
                      </h2>
                      <p className="mt-4 max-w-[42rem] whitespace-pre-wrap text-base leading-relaxed text-[var(--color-muted)]">
                        {description}
                      </p>
                    </section>
                  </Reveal>
                )}

                <Reveal delay={120}>
                  {galleryImages.length > 0 ? (
                    <div className="mt-8 grid gap-3 sm:grid-cols-2">
                      {galleryImages.map((src, index) => (
                        <div
                          key={`${src}-${index}`}
                          className={`relative overflow-hidden border border-[var(--color-border)] bg-[var(--color-background)] ${
                            index === 0 && galleryImages.length > 1
                              ? "aspect-[16/9] sm:col-span-2"
                              : "aspect-[4/3]"
                          }`}
                        >
                          <EventImage
                            src={src}
                            alt={`${event.title} image ${index + 1}`}
                            fallback={
                              <EventLogoArtwork
                                eventId={event.eventId + index * 100}
                              />
                            }
                            className="object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="relative mt-8 aspect-[16/9] w-full overflow-hidden border border-[var(--color-border)] bg-[var(--color-background)]">
                      <EventLogoArtwork eventId={event.eventId} />
                    </div>
                  )}
                </Reveal>

                {(hosts.length > 0 || event.hostDescription) && (
                  <Reveal delay={140}>
                    <section className="mt-10 border-t border-[var(--color-border)] pt-6">
                      <h2 className="font-mono text-[0.62rem] tracking-[0.16em] text-[var(--color-accent)] uppercase">
                        Hosted by
                      </h2>
                      {hosts.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {hosts.map((host, index) => (
                            <HostRow key={`${host.host_name}-${index}`} host={host} />
                          ))}
                        </div>
                      )}
                      {event.hostDescription && (
                        <p className="mt-4 max-w-[36rem] text-sm leading-relaxed text-[var(--color-muted)]">
                          {event.hostDescription}
                        </p>
                      )}
                    </section>
                  </Reveal>
                )}

                {event.speakers.length > 0 && (
                  <Reveal delay={160}>
                    <section className="mt-10 border-t border-[var(--color-border)] pt-6">
                      <h2 className="font-mono text-[0.62rem] tracking-[0.16em] text-[var(--color-accent)] uppercase">
                        Speakers
                      </h2>
                      <div className="mt-2">
                        {event.speakers.map((speaker) => (
                          <SpeakerRow key={speaker.speakerId} speaker={speaker} />
                        ))}
                      </div>
                    </section>
                  </Reveal>
                )}

                {event.status === "PUBLISHED" &&
                  !(isDemoMode() && isDemoEventId(event.eventId)) && (
                    <Reveal delay={180}>
                      <section className="mt-10 border-t border-[var(--color-border)] pt-6">
                        <EventAttendanceCheckIn event={event} />
                      </section>
                    </Reveal>
                  )}
              </article>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
