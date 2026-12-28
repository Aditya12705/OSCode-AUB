"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Camera,
  CheckCircle2,
  LoaderCircle,
  QrCode,
  RotateCcw,
} from "lucide-react";
import { useAuth } from "@/features/auth/auth-provider";
import { ApiError } from "@/lib/api/client";
import {
  getMyEventAttendance,
  scanAttendance,
  type AttendanceMarkResult,
  type UserEventAttendance,
} from "@/lib/api/attendance";
import type { OsCodeEvent } from "@/lib/api/event-types";
import { isProfileComplete } from "@/lib/profile-completeness";
import { EventProfileCompletionForm } from "./event-profile-completion-form";

const AttendanceScanner = dynamic(
  () =>
    import("@/features/attendance/attendance-scanner").then(
      (module) => module.AttendanceScanner,
    ),
  {
    ssr: false,
    loading: () => (
      <p role="status" className="mt-4 text-sm text-muted-dark">
        Loading camera scanner...
      </p>
    ),
  },
);

type CheckInState =
  | { key: string; kind: "none" }
  | { key: string; kind: "present"; attendance: UserEventAttendance }
  | { key: string; kind: "marked"; result: AttendanceMarkResult }
  | { key: string; kind: "error"; message: string };

function attendanceError(error: unknown) {
  if (!(error instanceof ApiError))
    return error instanceof Error
      ? error.message
      : "Attendance could not be processed.";
  switch (error.code) {
    case "ATTENDANCE_QR_EXPIRED":
      return "This QR code expired. Scan the current event code again.";
    case "CONFIRMED_REGISTRATION_REQUIRED":
      return "A confirmed registration for this event is required before attendance can be marked.";
    case "EVENT_NOT_STARTED":
      return "Attendance opens when the event starts.";
    case "EVENT_COMPLETED":
      return "Attendance is closed for this completed event.";
    case "ATTENDANCE_SESSION_INACTIVE":
      return "The attendance session has ended. Ask an admin to show the current QR code.";
    case "PROFILE_INCOMPLETE":
      return "Complete your OSCode profile before marking attendance.";
    default:
      return error.message;
  }
}

function formatMarkedAt(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

export function EventAttendanceCheckIn({ event }: { event: OsCodeEvent }) {
  const {
    status,
    user,
    profile,
    profileReady,
    accountLoading,
    signInWithGoogle,
  } = useAuth();
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const eventStarted = startedAt === event.startAt;
  const [checkIn, setCheckIn] = useState<CheckInState | null>(null);
  const [checkRevision, setCheckRevision] = useState(0);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [profileRequired, setProfileRequired] = useState(false);
  const [profileCompletedInline, setProfileCompletedInline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signInBusy, setSignInBusy] = useState(false);

  useEffect(() => {
    const startTime = Date.parse(event.startAt);
    if (!Number.isFinite(startTime)) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      if (timer) clearTimeout(timer);
      const remaining = startTime - Date.now();
      if (remaining <= 0) {
        setStartedAt(event.startAt);
        return;
      }
      timer = setTimeout(update, remaining);
    };
    const updateWhenVisible = () => {
      if (document.visibilityState === "visible") update();
    };

    update();
    document.addEventListener("visibilitychange", updateWhenVisible);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", updateWhenVisible);
    };
  }, [event.startAt]);

  const userId = user?.id;
  const checkKey = userId ? `${event.eventId}:${userId}` : null;
  const currentCheck = checkKey && checkIn?.key === checkKey ? checkIn : null;

  useEffect(() => {
    if (
      event.status !== "PUBLISHED" ||
      !eventStarted ||
      status !== "authenticated" ||
      accountLoading ||
      !userId
    )
      return;
    let active = true;
    const key = `${event.eventId}:${userId}`;
    void getMyEventAttendance(event.eventId)
      .then((attendance) => {
        if (!active) return;
        setCheckIn(
          attendance
            ? { key, kind: "present", attendance }
            : { key, kind: "none" },
        );
      })
      .catch((cause: unknown) => {
        if (active)
          setCheckIn({ key, kind: "error", message: attendanceError(cause) });
      });
    return () => {
      active = false;
    };
  }, [
    accountLoading,
    checkRevision,
    event.eventId,
    event.status,
    eventStarted,
    status,
    userId,
  ]);

  const submitToken = useCallback(
    async (token: string) => {
      if (!token.trim() || busy || !checkKey) return;
      setScannerOpen(false);
      setBusy(true);
      setError(null);
      try {
        const result = await scanAttendance(token.trim());
        setCheckIn({ key: checkKey, kind: "marked", result });
        try {
          const attendance = await getMyEventAttendance(event.eventId);
          if (attendance)
            setCheckIn({ key: checkKey, kind: "present", attendance });
        } catch {
          // A successful scan response already confirms attendance.
        }
      } catch (cause) {
        if (cause instanceof ApiError && cause.code === "PROFILE_INCOMPLETE") {
          setProfileRequired(true);
          setError(null);
        } else {
          setError(attendanceError(cause));
        }
      } finally {
        setBusy(false);
      }
    },
    [busy, checkKey, event.eventId],
  );

  const onScannedToken = useCallback(
    (token: string) => {
      if (token.startsWith(window.location.origin + "/a/")) {
        const url = new URL(token);
        if (/^\/a\/[A-Za-z0-9_-]{22}$/.test(url.pathname)) {
          window.location.assign(url.pathname);
          return;
        }
      }
      void submitToken(token);
    },
    [submitToken],
  );

  async function signIn() {
    setSignInBusy(true);
    setError(null);
    try {
      await signInWithGoogle(`/events/${event.eventId}`);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Google sign-in could not be started.",
      );
      setSignInBusy(false);
    }
  }

  if (event.status !== "PUBLISHED" || !eventStarted) return null;

  return (
    <section
      className="mt-7 border-t border-hairline-dark pt-6"
      aria-labelledby={`attendance-title-${event.eventId}`}
    >
      <p className="inline-flex items-center gap-2 font-mono text-xs font-medium tracking-[0.08em] text-cyan uppercase">
        <QrCode size={14} aria-hidden /> Event check-in
      </p>
      <h3
        id={`attendance-title-${event.eventId}`}
        className="mt-2 font-display text-xl font-semibold text-paper"
      >
        Scan the attendance QR
      </h3>
      {status === "loading" || accountLoading ? (
        <p
          role="status"
          className="mt-3 inline-flex items-center gap-2 text-sm text-muted-dark"
        >
          <LoaderCircle size={15} className="animate-spin" /> Checking your
          account...
        </p>
      ) : status === "unconfigured" ? (
        <p className="mt-2 text-sm leading-relaxed text-muted-dark">
          Sign-in is not configured for this OSCode environment.
        </p>
      ) : status === "signed-out" ? (
        <div>
          <p className="mt-2 text-sm leading-relaxed text-muted-dark">
            Sign in with your OSCode account to check in.
          </p>
          <button
            type="button"
            disabled={signInBusy}
            onClick={() => void signIn()}
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--color-text)] px-4 text-sm font-semibold text-[var(--color-background)] disabled:opacity-50"
          >
            <ArrowUpRight size={15} aria-hidden />
            {signInBusy ? "Opening sign-in..." : "Sign in to check in"}
          </button>
        </div>
      ) : currentCheck?.kind === "present" ||
        currentCheck?.kind === "marked" ? (
        <div className="mt-3 rounded-[var(--radius-card)] border border-cyan/40 bg-surface p-4">
          <p className="inline-flex items-center gap-2 font-semibold text-cyan">
            <CheckCircle2 size={17} aria-hidden />
            {currentCheck.kind === "present"
              ? "Attendance already recorded"
              : currentCheck.result.alreadyMarked
                ? "Attendance already recorded"
                : "Attendance marked"}
          </p>
          <p className="mt-1 text-sm text-muted-dark">
            {currentCheck.kind === "present"
              ? `Marked at ${formatMarkedAt(currentCheck.attendance.markedAt)}.`
              : currentCheck.result.message}
          </p>
        </div>
      ) : currentCheck?.kind === "error" ? (
        <div className="mt-3">
          <p role="alert" className="text-sm text-hazard">
            {currentCheck.message}
          </p>
          <button
            type="button"
            onClick={() => setCheckRevision((value) => value + 1)}
            className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-paper underline underline-offset-4"
          >
            <RotateCcw size={14} aria-hidden /> Check attendance again
          </button>
        </div>
      ) : !userId || !currentCheck ? (
        <p
          role="status"
          className="mt-3 inline-flex items-center gap-2 text-sm text-muted-dark"
        >
          <LoaderCircle size={15} className="animate-spin" /> Checking your
          attendance...
        </p>
      ) : !profileReady ? (
        <p
          role="status"
          className="mt-3 inline-flex items-center gap-2 text-sm text-muted-dark"
        >
          <LoaderCircle size={15} className="animate-spin" /> Checking your
          profile...
        </p>
      ) : (
        <>
          {profileRequired ? (
            <EventProfileCompletionForm
              onComplete={() => {
                setProfileCompletedInline(true);
                setProfileRequired(false);
                setError(null);
              }}
            />
          ) : (
            <>
              <p className="mt-2 text-sm leading-relaxed text-muted-dark">
                {event.walkIn ? "Scan the projected QR with your phone camera or use the scanner below. No second registration is needed." : "Scan the current QR code shown by an event admin. A confirmed registration is required."}
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setError(null);
                  if (isProfileComplete(profile) || profileCompletedInline) {
                    setScannerOpen(true);
                  } else {
                    setProfileRequired(true);
                  }
                }}
                className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--color-text)] px-4 text-sm font-semibold text-[var(--color-background)] disabled:opacity-50"
              >
                <Camera size={15} aria-hidden /> Scan with camera
              </button>
              {scannerOpen && (
                <AttendanceScanner
                  onToken={onScannedToken}
                  onClose={() => setScannerOpen(false)}
                />
              )}
            </>
          )}
        </>
      )}
      {busy && (
        <p
          role="status"
          className="mt-3 inline-flex items-center gap-2 text-sm text-muted-dark"
        >
          <LoaderCircle size={15} className="animate-spin" /> Verifying the
          signed token...
        </p>
      )}
      {error && (
        <div
          role="alert"
          className="mt-4 rounded-[var(--radius-card)] border border-hazard/40 bg-hazard/10 p-4 text-sm text-hazard"
        >
          <p>{error}</p>
          {error.includes("Complete your OSCode profile") && (
            <Link
              href="/profile"
              className="mt-2 inline-flex items-center gap-1 font-semibold underline"
            >
              Complete your profile
              <ArrowUpRight size={13} aria-hidden />
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
