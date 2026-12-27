"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Gamepad2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { hasTeamContent, siteData } from "@/content/site-data";
import { isDevelopment } from "@/lib/content-gate";
import { getPublicEvents } from "@/lib/api/events";
import type { OsCodeEvent } from "@/lib/api/event-types";
import {
  formatEventDateShort,
  formatEventTime,
} from "@/features/events/event-presentation";
import {
  getDevSampleScores,
  getTopScores,
  type LeaderboardEntry,
} from "@/lib/api/leaderboard";

function SectionShell({
  id,
  tone = "dark",
  children,
}: {
  id?: string;
  tone?: "dark" | "light";
  children: React.ReactNode;
}) {
  const dark = tone === "dark";
  const reduce = useReducedMotion();
  return (
    <motion.section
      id={id}
      initial={reduce ? false : { opacity: 0, y: 44 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      className={`relative isolate border-b ${
        dark
          ? "on-dark grain drafting-grid border-hairline-dark bg-void text-paper"
          : "border-[var(--color-text)]/15 bg-[var(--color-background)] text-[var(--color-text)]"
      }`}
    >
      <div className="mx-auto max-w-[84rem] px-4 py-14 sm:px-10 sm:py-20">
        {children}
      </div>
    </motion.section>
  );
}

function pickNextEvent(events: OsCodeEvent[], nowMs: number): OsCodeEvent | null {
  const future = events
    .filter((e) => e.status !== "COMPLETED" && e.status !== "CANCELLED")
    .filter((e) => {
      const end = Date.parse(e.endAt);
      return Number.isFinite(end) ? end >= nowMs : false;
    })
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
  return future[0] ?? null;
}

/** Short overview block: what the chapter is. Links to /about. */
export function AboutBlock() {
  return (
    <SectionShell id="about" tone="light">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <p className="font-mono text-xs tracking-[0.06em] text-[var(--color-accent)]">
            {siteData.about.branchLabel}
          </p>
          <h2 className="mt-3 max-w-[24ch] font-display text-statement font-semibold text-[var(--color-text)] [text-wrap:balance]">
            {siteData.about.statement}
          </h2>
        </div>
        <div className="flex flex-col items-start gap-4 lg:col-span-4">
          <p className="text-base leading-relaxed text-[var(--color-muted)]">
            {siteData.about.body}
          </p>
          <Button href="/about" variant="ink">
            {siteData.about.cta.label}
          </Button>
        </div>
      </div>
    </SectionShell>
  );
}

/** Next upcoming event block. Links to /events. */
export function NextEventBlock() {
  const [event, setEvent] = useState<OsCodeEvent | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getPublicEvents(0, 20)
      .then((page) => {
        if (active) {
          setEvent(pickNextEvent(page.content, Date.now()));
          setError(null);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Live events could not be reached right now.",
          );
        }
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <SectionShell id="next-event">
      <div
        data-loading={!loaded ? "true" : "false"}
        className="flex flex-wrap items-end justify-between gap-6"
      >
        <div>
          <p className="font-mono text-xs tracking-[0.06em] text-cyan">
            next event
          </p>
          <h2 className="mt-3 font-display text-display font-semibold text-paper">
            Next event
          </h2>
        </div>
        <Button href="/events" variant="ghost-dark">
          All events
        </Button>
      </div>

      {!loaded && (
        <div
          role="status"
          aria-label="Loading next event"
          className="mt-8 grid gap-3 rounded-[var(--radius-card)] border border-hairline-dark bg-surface p-6"
        >
          <span className="h-5 w-48 animate-pulse rounded-[var(--radius-card)] bg-[var(--color-background)]/10" />
          <span className="h-4 w-full max-w-md animate-pulse rounded-[var(--radius-card)] bg-[var(--color-background)]/8" />
        </div>
      )}

      {loaded && error && (
        <div
          role="alert"
          className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] border border-hazard/40 bg-surface p-6"
        >
          <p className="text-sm text-muted-dark">
            Live events could not be reached right now.
          </p>
          <Button href="/events" variant="ghost-dark">
            Open events page
          </Button>
        </div>
      )}

      {loaded && !error && event && (
        <article className="mt-8 flex flex-wrap items-center justify-between gap-6 rounded-[var(--radius-card)] border border-hairline-dark bg-surface p-6">
          <div className="min-w-0">
            <p className="font-mono text-xs text-cyan">
              {formatEventDateShort(event.startAt)} ·{" "}
              {formatEventTime(event.startAt)}
            </p>
            <h3 className="mt-2 font-display text-2xl font-semibold text-paper">
              {event.title}
            </h3>
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted-dark">
              <MapPin size={14} aria-hidden /> {event.venue}
            </p>
          </div>
          <Button href={`/events/${event.eventId}`}>View event</Button>
        </article>
      )}

      {loaded && !error && !event && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] border border-hairline-dark bg-surface p-6">
          <p className="text-sm text-muted-dark">
            No upcoming event is published right now.
          </p>
          <Button href="/events" variant="ghost-dark">
            See events
          </Button>
        </div>
      )}
    </SectionShell>
  );
}

/** Small team preview. Links to /team. Hidden in production while empty. */
export function TeamPreviewBlock() {
  if (!hasTeamContent && !isDevelopment) return null;
  const preview = siteData.team.slice(0, 3);
  return (
    <SectionShell id="team-preview" tone="light">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="font-mono text-xs tracking-[0.06em] text-[var(--color-accent)]">
            team
          </p>
          <h2 className="mt-3 font-display text-display font-semibold text-[var(--color-text)]">
            Team
          </h2>
        </div>
        <Button href="/team" variant="ghost-light">
          Meet the team
        </Button>
      </div>

      {preview.length > 0 ? (
        <ul className="mt-8 grid gap-4 sm:grid-cols-3">
          {preview.map((member) => (
            <li
              key={member.id}
              className="flex items-center gap-3 rounded-[var(--radius-card)] border border-[var(--color-text)]/15 bg-[var(--color-surface)] p-4"
            >
              {member.photo ? (
                <Image
                  src={member.photo.src}
                  alt={member.photo.alt}
                  width={48}
                  height={48}
                  className="size-12 shrink-0 rounded-full border border-cyan-deep/40 object-cover"
                />
              ) : (
                <span className="grid size-12 shrink-0 place-items-center rounded-full border border-cyan-deep/40 bg-void font-display text-lg font-semibold text-cyan">
                  {member.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-display text-base font-semibold text-[var(--color-text)]">
                  {member.name}
                </p>
                <p className="truncate text-xs text-[var(--color-muted)]">{member.role}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8 rounded-[var(--radius-card)] border border-dashed border-[var(--color-text)]/15 bg-[var(--color-surface)] p-5">
          <p className="inline-flex items-center gap-2 rounded-[var(--radius-card)] border border-hairline-dark bg-void px-2.5 py-1 font-mono text-[0.7rem] tracking-[0.06em] text-action uppercase">
            <span aria-hidden className="size-1.5 rounded-full bg-[var(--color-text)]" />
            Dev placeholder · hidden in production
          </p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <li
                key={index}
                className="flex items-center gap-3 rounded-[var(--radius-card)] border border-[var(--color-text)]/15 bg-[var(--color-background)] p-4"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-full border border-cyan-deep/40 bg-void font-display text-lg font-semibold text-cyan">
                  A
                </span>
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-semibold text-[var(--color-text)]">
                    Example member
                  </p>
                  <p className="truncate text-xs text-[var(--color-muted)]">
                    Role · not a real person
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </SectionShell>
  );
}

const GAME_PREVIEW: Array<{ label: string; value: string }> = [
  { label: "Commits", value: "+10 pts" },
  { label: "Shield", value: "1 hit" },
  { label: "Hazards", value: "Bugs & conflicts" },
];

/** Game preview block with top scores. Links to /play. */
export function GamePreviewBlock() {
  const [scores, setScores] = useState<LeaderboardEntry[]>(() =>
    getDevSampleScores(5),
  );

  useEffect(() => {
    if (isDevelopment) return;
    let active = true;
    void getTopScores(5).then((entries) => {
      if (active) setScores(entries);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <SectionShell id="game-preview">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <p className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.06em] text-cyan">
            <Gamepad2 size={14} aria-hidden /> arcade
          </p>
          <h2 className="mt-3 font-display text-display font-semibold text-paper">
            {siteData.arcade.title}
          </h2>
          <p className="mt-4 max-w-[36rem] text-base leading-relaxed text-muted-dark">
            {siteData.arcade.summary}
          </p>
          <dl className="mt-6 flex flex-wrap gap-3">
            {GAME_PREVIEW.map((item) => (
              <div
                key={item.label}
                className="rounded-[var(--radius-card)] border border-hairline-dark bg-void px-3.5 py-2"
              >
                <dt className="font-mono text-[0.7rem] text-cyan uppercase">
                  {item.label}
                </dt>
                <dd className="mt-0.5 font-display text-base font-semibold text-paper">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-7">
            <Button href={siteData.arcade.playHref} size="lg">
              Play Merge Rush
            </Button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-[var(--radius-card)] border border-hairline-dark bg-surface p-6">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-xs tracking-[0.06em] text-cyan">
                top scores
              </p>
              <span className="font-mono text-[0.7rem] text-muted-dark">
                name · score
              </span>
            </div>
            {scores.length > 0 ? (
              <ol className="mt-4 divide-y divide-hairline-dark">
                {scores.map((entry) => (
                  <li
                    key={entry.rank}
                    className="flex items-center justify-between gap-4 py-2.5 font-mono text-sm"
                  >
                    <span className="text-muted-dark">#{entry.rank}</span>
                    <span className="min-w-0 flex-1 truncate text-paper">
                      {entry.name}
                    </span>
                    <span className="font-semibold text-cyan tabular-nums">
                      {entry.score}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-3 text-sm text-muted-dark">
                The public leaderboard appears once scores can be saved to
                accounts.
              </p>
            )}
            {isDevelopment && scores.length > 0 && (
              <p className="mt-4 border-t border-hairline-dark pt-3 font-mono text-[0.7rem] text-action">
                Dev sample scores — not shown in production
              </p>
            )}
          </div>
        </div>
      </div>
    </SectionShell>
  );
}

/** Join block. Links to /join. */
export function JoinBlock() {
  return (
    <SectionShell id="join" tone="light">
      <div className="flex flex-wrap items-center justify-between gap-8">
        <div>
          <p className="font-mono text-xs tracking-[0.06em] text-[var(--color-accent)]">
            {siteData.join.branchLabel}
          </p>
          <h2 className="mt-3 font-display text-display font-semibold text-[var(--color-text)] [text-wrap:balance]">
            {siteData.join.headline}
          </h2>
          <p className="mt-4 max-w-[34rem] text-lede text-[var(--color-muted)]">
            Join the chapter, make your first commit, and find people to build
            with.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button href="/join" size="lg">
            {siteData.join.joinCtaLabel}
          </Button>
          <Button
            href="/signin?next=%2Fprofile"
            variant="ghost-light"
            size="lg"
            arrow={false}
          >
            Sign in
          </Button>
        </div>
      </div>
    </SectionShell>
  );
}
