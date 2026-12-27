"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import { ArrowUpRight, LoaderCircle, LogIn, RotateCcw, Ticket } from "lucide-react";
import { useAuth } from "@/features/auth/auth-provider";
import {
  cancelMyEventRegistration,
  getMyEventRegistration,
  registerForEvent,
  type UserEventRegistration,
} from "@/lib/api/registrations";
import type { OsCodeEvent } from "@/lib/api/event-types";
import { ApiError } from "@/lib/api/client";
import { isProfileComplete } from "@/lib/profile-completeness";
import { isDemoEventId, isDemoMode } from "@/lib/demo-events";
import { useNowMs } from "@/lib/use-now";
import { EventProfileCompletionForm } from "./event-profile-completion-form";
import {
  formatEventDate,
  getEventDisplayStatus,
} from "./event-presentation";

function StatusLine({ label }: { label: string }) {
  return (
    <p className="font-mono text-[0.62rem] tracking-[0.16em] text-[var(--color-accent)] uppercase">
      {label}
    </p>
  );
}

const PanelShell = forwardRef<HTMLElement, { children: React.ReactNode }>(
  function PanelShell({ children }, ref) {
    return (
      <section
        ref={ref}
        id="event-registration-panel"
        aria-label="Event registration"
        className="scroll-mt-24 border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6"
      >
        {children}
      </section>
    );
  },
);

function MobilePanelCta({
  panelRef,
  label,
  onClick,
  disabled = false,
}: {
  panelRef: React.RefObject<HTMLElement | null>;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  const [panelOffscreen, setPanelOffscreen] = useState(false);

  useEffect(() => {
    const element = panelRef.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setPanelOffscreen(!entry.isIntersecting),
      { threshold: 0.15 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [panelRef]);

  if (!panelOffscreen) return null;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="fixed right-4 bottom-4 left-4 z-[45] inline-flex min-h-12 items-center justify-center gap-2 rounded-[2px] border border-[var(--color-text)] bg-[var(--color-text)] px-4 text-[0.58rem] font-semibold tracking-[0.16em] whitespace-nowrap text-[var(--color-background)] uppercase shadow-[0_16px_40px_color-mix(in_srgb, var(--color-background)_55%,transparent)] disabled:opacity-60 md:hidden"
    >
      {label}
    </button>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert">
      <StatusLine label="Registration" />
      <p className="mt-4 text-sm leading-relaxed text-[var(--color-danger)]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-[var(--color-text)] bg-[var(--color-text)] px-4 text-[0.62rem] font-semibold tracking-[0.18em] text-[var(--color-background)] uppercase"
        >
          <RotateCcw size={14} aria-hidden /> Try again
        </button>
      )}
    </div>
  );
}

function TicketCard({
  event,
  name,
  enrollmentNumber,
  demo,
  busy,
  onCancel,
}: {
  event: OsCodeEvent;
  name: string;
  enrollmentNumber: string;
  demo?: boolean;
  busy: boolean;
  onCancel: () => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <StatusLine label="Your ticket" />
        <Ticket size={17} aria-hidden className="text-[var(--color-accent)]" />
      </div>
      <h3
        className="mt-4 text-[clamp(1.7rem,1.4rem+1.2vw,2.4rem)] leading-[1.02] font-light text-[var(--color-text)]"
        style={{ fontFamily: "var(--font-serif)" }}
      >
        {event.title}
      </h3>
      <dl className="mt-5 grid gap-0 border-t border-[var(--color-border)] text-sm">
        <div className="flex justify-between gap-4 border-b border-[var(--color-border)] py-2.5">
          <dt className="text-[var(--color-muted)]">Date</dt>
          <dd className="text-right text-[var(--color-text)]">
            {formatEventDate(event.startAt)}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-[var(--color-border)] py-2.5">
          <dt className="text-[var(--color-muted)]">Venue</dt>
          <dd className="text-right text-[var(--color-text)]">{event.venue}</dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-[var(--color-border)] py-2.5">
          <dt className="text-[var(--color-muted)]">Name</dt>
          <dd className="text-right text-[var(--color-text)]">{name}</dd>
        </div>
        <div className="flex justify-between gap-4 py-2.5">
          <dt className="text-[var(--color-muted)]">Enrollment number</dt>
          <dd className="text-right font-mono text-[0.72rem] text-[var(--color-text)]">
            {enrollmentNumber}
          </dd>
        </div>
      </dl>
      {demo && (
        <p className="mt-4 font-mono text-[0.58rem] leading-relaxed tracking-[0.08em] text-[var(--color-accent)] uppercase">
          Demo preview · ticket not saved
        </p>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={onCancel}
        className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-[var(--color-border)] px-4 text-[0.62rem] font-semibold tracking-[0.18em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-danger)] hover:text-[var(--color-danger)] disabled:opacity-50"
      >
        {busy && <LoaderCircle size={14} className="animate-spin" />}
        Cancel registration
      </button>
    </div>
  );
}

function DemoProfileForm({ onSave }: { onSave: () => void }) {
  return (
    <div>
      <StatusLine label="Complete your profile" />
      <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
        Only the missing details are asked for. In this demo fixture, saving
        stays local and nothing is saved.
      </p>
      <form
        className="mt-4 grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          onSave();
        }}
      >
        <label className="grid gap-1.5 text-[0.62rem] tracking-[0.16em] text-[var(--color-muted)] uppercase">
          Full name
          <input
            className="min-h-11 rounded-[2px] border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-sm text-[var(--color-text)]"
            defaultValue="Demo Student"
            required
          />
        </label>
        <label className="grid gap-1.5 text-[0.62rem] tracking-[0.16em] text-[var(--color-muted)] uppercase">
          Enrollment number
          <input
            className="min-h-11 rounded-[2px] border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-sm text-[var(--color-text)]"
            defaultValue="AUB20260001"
            required
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1.5 text-[0.62rem] tracking-[0.16em] text-[var(--color-muted)] uppercase">
            Course
            <select className="min-h-11 rounded-[2px] border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-sm text-[var(--color-text)]">
              <option>B.Tech</option>
            </select>
          </label>
          <label className="grid gap-1.5 text-[0.62rem] tracking-[0.16em] text-[var(--color-muted)] uppercase">
            Year
            <select className="min-h-11 rounded-[2px] border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-sm text-[var(--color-text)]">
              <option>2nd Year</option>
            </select>
          </label>
        </div>
        <button
          type="submit"
          className="event-cta-button mt-2 inline-flex min-h-11 items-center justify-center rounded-[2px] border border-[var(--color-text)] bg-[var(--color-text)] px-5 text-[0.62rem] font-semibold tracking-[0.18em] text-[var(--color-background)] uppercase"
        >
          Save profile and continue
        </button>
      </form>
    </div>
  );
}

export function EventRegistrationPanel({
  event,
  onRegistrationChanged,
}: {
  event: OsCodeEvent;
  onRegistrationChanged: () => void;
}) {
  const {
    status,
    profile,
    profileReady,
    accountLoading,
    signInWithGoogle,
  } = useAuth();
  const nowMs = useNowMs(1000);
  const effectiveNow = nowMs ?? 0;
  const displayStatus = getEventDisplayStatus(event, effectiveNow);
  const demoEvent = isDemoMode() && isDemoEventId(event.eventId);
  const [preview, setPreview] = useState<string | null>(null);
  const [demoRegistration, setDemoRegistration] = useState(false);
  const [busyAction, setBusyAction] = useState<"register" | "cancel" | null>(null);
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoFailed, setDemoFailed] = useState(false);

  type LookupResult =
    | { key: string; kind: "registered"; registration: UserEventRegistration }
    | { key: string; kind: "none" }
    | { key: string; kind: "error"; message: string };

  const [lookup, setLookup] = useState<LookupResult | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const panelRef = useRef<HTMLElement | null>(null);
  const key = status === "authenticated" ? `${event.eventId}` : null;
  const currentLookup = key && lookup?.key === key ? lookup : null;

  function bringPanelIntoView() {
    window.setTimeout(() => {
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }

  useEffect(() => {
    if (!demoEvent) return;
    const timer = window.setTimeout(() => {
      setPreview(new URLSearchParams(window.location.search).get("demoState"));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [demoEvent]);

  useEffect(() => {
    if (demoEvent || !key || status !== "authenticated") return;
    let active = true;
    void getMyEventRegistration(event.eventId)
      .then((result) => {
        if (active) setLookup({ key, kind: "registered", registration: result });
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 404) {
          setLookup({ key, kind: "none" });
        } else {
          setLookup({
            key,
            kind: "error",
            message:
              error instanceof Error
                ? error.message
                : "Your registration could not be checked.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [demoEvent, event.eventId, key, reloadKey, status]);

  const capacityKnown =
    typeof event.capacity === "number" && event.capacity > 0;
  const registeredCount =
    typeof event.total_registered === "number"
      ? event.total_registered
      : null;
  const seatsLeft =
    capacityKnown && registeredCount !== null
      ? Math.max(0, event.capacity! - registeredCount)
      : null;
  const closingValid = Number.isFinite(Date.parse(event.registrationDeadline));

  function metaLine() {
    return (
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--color-muted)]">
        {seatsLeft !== null && (
          <span>
            {seatsLeft} {seatsLeft === 1 ? "seat" : "seats"} left
          </span>
        )}
        {closingValid && (
          <span>Registration closes {formatEventDate(event.registrationDeadline)}</span>
        )}
      </div>
    );
  }

  if (event.status === "CANCELLED") {
    return (
      <PanelShell>
        <StatusLine label="Registration" />
        <h3
          className="mt-3 text-2xl leading-tight font-light text-[var(--color-text)]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          This event was cancelled.
        </h3>
        <p className="mt-2 text-sm text-[var(--color-muted)]">
          Registration is closed. Follow the chapter for the next session.
        </p>
      </PanelShell>
    );
  }

  if (displayStatus === "Past") {
    return (
      <PanelShell>
        <StatusLine label="Registration" />
        <h3
          className="mt-3 text-2xl leading-tight font-light text-[var(--color-text)]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          This event has ended.
        </h3>
        <p className="mt-2 text-sm text-[var(--color-muted)]">
          Registration is closed for past events.
        </p>
      </PanelShell>
    );
  }

  if (displayStatus === "Full") {
    return (
      <PanelShell>
        <StatusLine label="Registration full" />
        <h3
          className="mt-3 text-2xl leading-tight font-light text-[var(--color-text)]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          All seats are filled.
        </h3>
        {metaLine()}
        <p className="mt-3 text-sm text-[var(--color-muted)]">
          This event is at capacity. Watch for cancellations or join the next
          session.
        </p>
      </PanelShell>
    );
  }

  if (displayStatus === "Closed") {
    return (
      <PanelShell>
        <StatusLine label="Registration closed" />
        <h3
          className="mt-3 text-2xl leading-tight font-light text-[var(--color-text)]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          Registration is closed.
        </h3>
        {closingValid && (
          <p className="mt-2 text-sm text-[var(--color-muted)]">
            Registration closed on {formatEventDate(event.registrationDeadline)}.
          </p>
        )}
      </PanelShell>
    );
  }

  // Demo fixture branch — local state only, never writes to the backend.
  if (demoEvent) {
    const demoProfileName = "Demo Student";
    const demoEnrollment = "AUB20260001";
    const state = preview ?? (demoRegistration ? "registered" : "open");
    const failNext = event.eventId === 900008;

    function beginDemoRegistration() {
      setDemoBusy(true);
      setPreview("registering");
      window.setTimeout(() => {
        setDemoBusy(false);
        if (failNext) {
          setDemoFailed(true);
          setPreview("failed");
        } else {
          setDemoRegistration(true);
          setPreview("registered");
          onRegistrationChanged();
        }
        bringPanelIntoView();
      }, 650);
    }

    if (state === "signed-out") {
      return (
        <PanelShell ref={panelRef}>
          <StatusLine label="Register" />
          <h3
            className="mt-3 text-2xl leading-tight font-light text-[var(--color-text)]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Sign in to register.
          </h3>
          {metaLine()}
          <p className="mt-3 text-sm text-[var(--color-muted)]">
            Demo state: signed out. Sign-in returns you to this event.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle(`/events/${event.eventId}`)}
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-[var(--color-text)] bg-[var(--color-text)] px-5 text-[0.62rem] font-semibold tracking-[0.18em] text-[var(--color-background)] uppercase"
          >
            <LogIn size={14} aria-hidden /> Sign in to register
          </button>
          <MobilePanelCta
            panelRef={panelRef}
            label="Sign in to register"
            onClick={() => void signInWithGoogle(`/events/${event.eventId}`)}
          />
        </PanelShell>
      );
    }

    if (state === "profile-incomplete") {
      return (
        <PanelShell ref={panelRef}>
          <DemoProfileForm onSave={() => setPreview("open")} />
          <MobilePanelCta
            panelRef={panelRef}
            label="Complete profile"
            onClick={bringPanelIntoView}
          />
        </PanelShell>
      );
    }

    if (state === "registering") {
      return (
        <PanelShell ref={panelRef}>
          <StatusLine label="Register" />
          {metaLine()}
          <p className="mt-4 text-sm text-[var(--color-muted)]">
            Demo profile: {demoProfileName} · {demoEnrollment}
          </p>
          <button
            type="button"
            disabled
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[2px] border border-[var(--color-text)] bg-[var(--color-text)] px-4 text-[0.58rem] font-semibold tracking-[0.16em] whitespace-nowrap text-[var(--color-background)] uppercase"
          >
            <LoaderCircle size={14} className="animate-spin" /> Registering…
          </button>
        </PanelShell>
      );
    }

    if (state === "failed" || demoFailed) {
      return (
        <PanelShell ref={panelRef}>
          <ErrorState
            message="Demo failure: registration could not be completed. Try again."
            onRetry={() => {
              setDemoFailed(false);
              setPreview("open");
            }}
          />
          <MobilePanelCta
            panelRef={panelRef}
            label="Try again"
            onClick={() => {
              setDemoFailed(false);
              setPreview("open");
              bringPanelIntoView();
            }}
          />
        </PanelShell>
      );
    }

    if (state === "registered") {
      return (
        <PanelShell ref={panelRef}>
          <TicketCard
            event={event}
            name={demoProfileName}
            enrollmentNumber={demoEnrollment}
            demo
            busy={demoBusy}
            onCancel={() => {
              setDemoRegistration(false);
              setPreview("open");
            }}
          />
          <MobilePanelCta
            panelRef={panelRef}
            label="View ticket"
            onClick={bringPanelIntoView}
          />
        </PanelShell>
      );
    }

    return (
      <PanelShell ref={panelRef}>
        <StatusLine label="Register" />
        {metaLine()}
        <p className="mt-4 text-sm text-[var(--color-muted)]">
          Demo profile: {demoProfileName} · {demoEnrollment}
        </p>
        <button
          type="button"
          disabled={demoBusy}
          onClick={beginDemoRegistration}
          className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-[2px] border border-[var(--color-text)] bg-[var(--color-text)] px-5 text-[0.62rem] font-semibold tracking-[0.18em] text-[var(--color-background)] uppercase disabled:opacity-60"
        >
          <ArrowUpRight size={14} aria-hidden /> Register
        </button>
        <MobilePanelCta
          panelRef={panelRef}
          label="Register"
          disabled={demoBusy}
          onClick={beginDemoRegistration}
        />
      </PanelShell>
    );
  }

  async function signIn() {
    setActionError(null);
    try {
      await signInWithGoogle(`/events/${event.eventId}`);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Google sign-in could not be started.",
      );
    }
  }

  async function register() {
    if (busyAction || !key || currentLookup?.kind === "registered") return;
    setBusyAction("register");
    setActionError(null);
    try {
      const result = await registerForEvent(event.eventId);
      setLookup({ key, kind: "registered", registration: result });
      onRegistrationChanged();
      bringPanelIntoView();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Registration could not be completed.",
      );
      bringPanelIntoView();
    } finally {
      setBusyAction(null);
    }
  }

  async function cancel() {
    if (
      !currentLookup ||
      currentLookup.kind !== "registered" ||
      !window.confirm(`Cancel your registration for “${event.title}”?`)
    )
      return;
    setBusyAction("cancel");
    setActionError(null);
    try {
      await cancelMyEventRegistration(event.eventId);
      if (key) setLookup({ key, kind: "none" });
      onRegistrationChanged();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Registration could not be cancelled.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <PanelShell ref={panelRef}>
      <StatusLine label="Register" />
      {metaLine()}

      {status === "unconfigured" ? (
        <p className="mt-4 text-sm text-[var(--color-muted)]">
          Sign-in is unavailable right now. Please check back soon.
        </p>
      ) : status === "loading" || accountLoading ? (
        <p role="status" className="mt-4 inline-flex items-center gap-2 text-sm text-[var(--color-muted)]">
          <LoaderCircle size={15} className="animate-spin" /> Checking your account…
        </p>
      ) : status === "signed-out" ? (
        <>
          <h3
            className="mt-4 text-2xl leading-tight font-light text-[var(--color-text)]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Sign in to register.
          </h3>
          <p className="mt-2 text-sm text-[var(--color-muted)]">
            Sign in with Google and we’ll bring you back to this event.
          </p>
          <button
            type="button"
            onClick={() => void signIn()}
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-[var(--color-text)] bg-[var(--color-text)] px-5 text-[0.62rem] font-semibold tracking-[0.18em] text-[var(--color-background)] uppercase"
          >
            <LogIn size={14} aria-hidden /> Sign in to register
          </button>
          {actionError && <p role="alert" className="mt-3 text-sm text-[var(--color-danger)]">{actionError}</p>}
        </>
      ) : !profileReady ? (
        <p role="status" className="mt-4 inline-flex items-center gap-2 text-sm text-[var(--color-muted)]">
          <LoaderCircle size={15} className="animate-spin" /> Loading your profile…
        </p>
      ) : !isProfileComplete(profile) ? (
        <>
          <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]">
            Complete the missing profile details below to continue.
          </p>
          <EventProfileCompletionForm
            purpose="register"
            onComplete={() => setReloadKey((value) => value + 1)}
          />
        </>
      ) : currentLookup?.kind === "error" ? (
        <div className="mt-4">
          <ErrorState
            message={currentLookup.message}
            onRetry={() => {
              setLookup(null);
              setReloadKey((value) => value + 1);
            }}
          />
        </div>
      ) : !currentLookup ? (
        <p role="status" className="mt-4 inline-flex items-center gap-2 text-sm text-[var(--color-muted)]">
          <LoaderCircle size={15} className="animate-spin" /> Checking your registration…
        </p>
      ) : currentLookup.kind === "registered" ? (
        <div className="mt-5">
          <TicketCard
            event={event}
            name={profile?.fullName ?? ""}
            enrollmentNumber={profile?.enrollmentNumber ?? ""}
            busy={busyAction === "cancel"}
            onCancel={() => void cancel()}
          />
          {actionError && <p role="alert" className="mt-3 text-sm text-[var(--color-danger)]">{actionError}</p>}
        </div>
      ) : (
        <div className="mt-5">
          <dl className="grid gap-0 border-t border-[var(--color-border)] text-sm">
            <div className="flex justify-between gap-4 border-b border-[var(--color-border)] py-2.5">
              <dt className="text-[var(--color-muted)]">Name</dt>
              <dd className="text-right text-[var(--color-text)]">{profile?.fullName}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[var(--color-border)] py-2.5">
              <dt className="text-[var(--color-muted)]">Enrollment number</dt>
              <dd className="text-right font-mono text-[0.72rem] text-[var(--color-text)]">
                {profile?.enrollmentNumber}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-[var(--color-muted)]">Branch / year</dt>
              <dd className="text-right text-[var(--color-text)]">
                {profile?.department?.name} · {profile?.academicYear?.name}
              </dd>
            </div>
          </dl>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void register()}
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[2px] border border-[var(--color-text)] bg-[var(--color-text)] px-4 text-[0.58rem] font-semibold tracking-[0.16em] whitespace-nowrap text-[var(--color-background)] uppercase disabled:opacity-60"
          >
            {busyAction === "register" ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <ArrowUpRight size={15} aria-hidden />
            )}
            {busyAction === "register" ? "Registering…" : "Register"}
          </button>
          {actionError && <p role="alert" className="mt-3 text-sm text-[var(--color-danger)]">{actionError}</p>}
        </div>
      )}
      {status === "signed-out" && (
        <MobilePanelCta
          panelRef={panelRef}
          label="Sign in to register"
          onClick={() => void signIn()}
        />
      )}
      {status === "authenticated" &&
        profileReady &&
        !isProfileComplete(profile) && (
          <MobilePanelCta
            panelRef={panelRef}
            label="Complete profile"
            onClick={bringPanelIntoView}
          />
        )}
      {status === "authenticated" &&
        profileReady &&
        isProfileComplete(profile) &&
        currentLookup?.kind === "none" && (
          <MobilePanelCta
            panelRef={panelRef}
            label={busyAction === "register" ? "Registering…" : "Register"}
            disabled={busyAction !== null}
            onClick={() => void register()}
          />
        )}
      {status === "authenticated" &&
        profileReady &&
        isProfileComplete(profile) &&
        currentLookup?.kind === "registered" && (
          <MobilePanelCta
            panelRef={panelRef}
            label="View ticket"
            onClick={bringPanelIntoView}
          />
        )}
    </PanelShell>
  );
}
