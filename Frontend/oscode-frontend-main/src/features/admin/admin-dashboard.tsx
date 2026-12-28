"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  LoaderCircle,
  RefreshCw,
  Users,
} from "lucide-react";
import { getAdminMetrics, type AdminMetrics } from "@/lib/api/admin-metrics";
import { isDemoMode } from "@/lib/demo-events";

const QUICK_LINKS = [
  { href: "/admin/quizzes", label: "Live quizzes", description: "Build a quiz, host each question and export the leaderboard.", icon: ClipboardCheck },
  {
    href: "/admin/events",
    label: "Events",
    description: "Create, edit, publish, unpublish and cancel events.",
    icon: CalendarDays,
  },
  {
    href: "/admin/registrations",
    label: "Registrations",
    description: "Search, filter and export registrations per event.",
    icon: ClipboardList,
  },
  {
    href: "/admin/attendance",
    label: "Attendance",
    description: "Scan QR check-ins and mark attendance manually.",
    icon: ClipboardCheck,
  },
  {
    href: "/admin/profiles",
    label: "Members",
    description: "Search, view and edit member profiles.",
    icon: Users,
  },
];

const METRICS: Array<{ key: keyof AdminMetrics; label: string }> = [
  { key: "events", label: "Events" },
  { key: "members", label: "Members" },
  { key: "registrations", label: "Registrations" },
  { key: "checkIns", label: "Check-ins" },
];

export default function AdminDashboard() {
  const demo = isDemoMode();
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    void getAdminMetrics()
      .then((result) => {
        if (!active) return;
        setMetrics(result);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Overview metrics could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  function retry() {
    setLoading(true);
    setError(null);
    setReloadKey((value) => value + 1);
  }

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[2px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-9">
        <p className="font-mono text-[0.64rem] tracking-[0.14em] text-[var(--color-accent)] uppercase">
          {demo ? "Demo preview · mock data only" : "Admin workspace"}
        </p>
        <h2
          className="mt-3 max-w-2xl text-[clamp(2rem,1.4rem+2.6vw,3.5rem)] leading-[0.98] font-light text-[var(--color-text)]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          Manage the OSCode community.
        </h2>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--color-muted)]">
          {demo
            ? "This preview runs entirely on local mock data. No requests are sent to the live backend and changes disappear on refresh."
            : "Profiles, events, registrations and attendance from one protected workspace."}
        </p>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-[var(--color-danger)]/35 bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text)]"
        >
          <p>
            <span className="font-semibold text-[var(--color-danger)]">
              Overview metrics could not be loaded.
            </span>{" "}
            <span className="text-[var(--color-muted)]">{error}</span>
          </p>
          <button
            type="button"
            onClick={retry}
            disabled={loading}
            className="inline-flex min-h-9 items-center gap-2 rounded-[2px] border border-[var(--color-border)] px-3 text-[0.6rem] font-semibold tracking-[0.14em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] disabled:opacity-50"
          >
            {loading ? (
              <LoaderCircle size={13} className="animate-spin" />
            ) : (
              <RefreshCw size={13} />
            )}
            Retry
          </button>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {METRICS.map((metric) => {
          const value = metrics?.[metric.key];
          return (
            <div
              key={metric.key}
              className="rounded-[2px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
            >
              <p className="font-mono text-[0.6rem] tracking-[0.16em] text-[var(--color-muted)] uppercase">
                {metric.label}
              </p>
              {loading ? (
                <span
                  aria-label={`Loading ${metric.label}`}
                  className="mt-3 block h-9 w-16 animate-pulse rounded-[2px] bg-[var(--color-accent-soft)]"
                />
              ) : (
                <p
                  className="mt-3 text-4xl leading-none font-light text-[var(--color-text)]"
                  style={{ fontFamily: "var(--font-serif)" }}
                >
                  {typeof value === "number" ? value.toLocaleString("en-IN") : "—"}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {QUICK_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-start gap-4 rounded-[2px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition-colors hover:border-[var(--color-accent)]/40"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-[2px] border border-[var(--color-accent)]/25 text-[var(--color-accent)]">
                <Icon size={18} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-[family-name:var(--font-serif)] text-2xl leading-none font-light">
                  {item.label}
                </span>
                <span className="mt-2 block text-sm leading-relaxed text-[var(--color-muted)]">
                  {item.description}
                </span>
              </span>
              <ArrowUpRight
                size={17}
                aria-hidden
                className="shrink-0 text-[var(--color-muted)] transition-colors group-hover:text-[var(--color-accent)]"
              />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
