"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, CalendarDays, CheckCircle2, LoaderCircle, QrCode, ShieldCheck } from "lucide-react";
import { Footer } from "@/components/footer";
import { PageHeader } from "@/components/ui/page-header";
import { useAuth } from "@/features/auth/auth-provider";
import { ApiError } from "@/lib/api/client";
import { getAllPublicEvents } from "@/lib/api/events";
import type { OsCodeEvent } from "@/lib/api/event-types";
import { getMyEventAttendance, scanAttendance, type AttendanceMarkResult, type UserEventAttendance } from "@/lib/api/attendance";

const AttendanceScanner = dynamic(
  () => import("./attendance-scanner").then((module) => module.AttendanceScanner),
  { ssr: false, loading: () => <p role="status" className="mt-5 text-sm text-ink/55">Loading camera scanner...</p> },
);

type AttendanceLookup =
  | { eventId: number; userId: string; kind: "loading" }
  | { eventId: number; userId: string; kind: "none" }
  | { eventId: number; userId: string; kind: "record"; attendance: UserEventAttendance }
  | { eventId: number; userId: string; kind: "error"; message: string };

type ScanFeedback =
  | { userId: string; kind: "result"; result: AttendanceMarkResult }
  | { userId: string; kind: "error"; message: string; code?: string };

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

function errorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return error instanceof Error ? error.message : "Attendance could not be processed.";
  switch (error.code) {
    case "ATTENDANCE_QR_EXPIRED": return "This QR code expired. Scan the current event code again.";
    case "CONFIRMED_REGISTRATION_REQUIRED": return "A confirmed registration for this event is required before attendance can be marked.";
    case "EVENT_NOT_STARTED": return "Attendance opens when the event starts.";
    case "EVENT_COMPLETED": return "Attendance is closed for this completed event.";
    case "ATTENDANCE_SESSION_INACTIVE": return "The attendance session has ended. Ask an admin to show the current QR code.";
    case "PROFILE_INCOMPLETE": return "Complete your OSCode profile before marking attendance.";
    default: return error.message;
  }
}

export function UserAttendanceWorkspace() {
  const { status, user, accountLoading, authError, signInWithGoogle } = useAuth();
  const userId = user?.id;
  const [events, setEvents] = useState<OsCodeEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [eventsRevision, setEventsRevision] = useState(0);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [lookupRevision, setLookupRevision] = useState(0);
  const [lookup, setLookup] = useState<AttendanceLookup | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanBusy, setScanBusy] = useState(false);
  const [scanFeedback, setScanFeedback] = useState<ScanFeedback | null>(null);
  const [signInError, setSignInError] = useState<string | null>(null);
  const [signInBusy, setSignInBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void getAllPublicEvents().then((result) => {
      if (active) {
        setEvents(result);
        setEventsError(null);
      }
    }).catch((cause: unknown) => {
      if (active) setEventsError(cause instanceof Error ? cause.message : "Events could not be loaded.");
    }).finally(() => {
      if (active) setEventsLoading(false);
    });
    return () => { active = false; };
  }, [eventsRevision]);

  useEffect(() => {
    if (status !== "authenticated" || !userId || !selectedEventId) return;
    let active = true;
    void getMyEventAttendance(selectedEventId).then((attendance) => {
      if (active) setLookup(attendance ? { eventId: selectedEventId, userId, kind: "record", attendance } : { eventId: selectedEventId, userId, kind: "none" });
    }).catch((cause: unknown) => {
      if (active) setLookup({ eventId: selectedEventId, userId, kind: "error", message: errorMessage(cause) });
    });
    return () => { active = false; };
  }, [lookupRevision, selectedEventId, status, userId]);

  function chooseEvent(value: string) {
    const eventId = value ? Number(value) : null;
    setSelectedEventId(eventId);
    setLookup(eventId && status === "authenticated" && userId ? { eventId, userId, kind: "loading" } : null);
  }

  const submitToken = useCallback(async (token: string) => {
    const cleanToken = token.trim();
    if (!cleanToken) return;
    setScannerOpen(false);
    setScanBusy(true);
    setScanFeedback(null);
    try {
      const result = await scanAttendance(cleanToken);
      if (userId) setScanFeedback({ userId, kind: "result", result });
      if (selectedEventId && userId) {
        setLookup({ eventId: selectedEventId, userId, kind: "loading" });
        setLookupRevision((current) => current + 1);
      }
    } catch (cause) {
      if (userId) setScanFeedback({ userId, kind: "error", message: errorMessage(cause), code: cause instanceof ApiError ? cause.code : undefined });
    } finally {
      setScanBusy(false);
    }
  }, [selectedEventId, userId]);

  const handleScannerToken = useCallback((token: string) => {
    void submitToken(token);
  }, [submitToken]);

  async function signIn() {
    setSignInBusy(true);
    setSignInError(null);
    try {
      await signInWithGoogle("/attendance");
    } catch (cause) {
      setSignInError(cause instanceof Error ? cause.message : "Google sign-in could not be started.");
      setSignInBusy(false);
    }
  }

  const currentLookup = selectedEventId && status === "authenticated" && userId && lookup?.eventId === selectedEventId && lookup.userId === userId ? lookup : null;
  const currentScanFeedback = status === "authenticated" && userId && scanFeedback?.userId === userId ? scanFeedback : null;

  return (
    <>
      <main id="main">
        <PageHeader>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-lime">OSCode / Check-in</p>
          <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-end">
            <div className="min-w-0"><h1 className="max-w-4xl font-display text-[clamp(2.8rem,1.4rem+5vw,5.8rem)] leading-[0.95] font-bold tracking-[-0.045em] [text-wrap:balance]">Show up. Scan in.</h1><p className="mt-5 max-w-2xl text-lede text-ivory/80">Scan the current OSCode event QR to record your attendance. Your account and event are verified securely by the backend.</p></div>
            <div className="glass w-full min-w-0 rounded-[var(--radius-card)] p-5 text-sm text-ivory/80"><span className="grid size-10 place-items-center rounded-[var(--radius-card)] bg-lime text-ink"><ShieldCheck size={19}/></span><p className="mt-4 font-display text-lg font-bold text-ivory">One quick check-in</p><p className="mt-1 leading-relaxed">Signed QR tokens expire quickly. Keep this page ready and scan the code currently shown by an admin.</p></div>
          </div>
        </PageHeader>

        <section className="relative z-10 -mt-12 rounded-t-[2.5rem] bg-ivory py-14 pb-28 sm:py-16">
          <div className="mx-auto grid w-full max-w-[84rem] grid-cols-1 gap-6 px-6 sm:px-10 lg:grid-cols-12">
            <section className="min-w-0 rounded-[2rem] border border-ink/10 bg-[var(--color-raised)] p-5 shadow-[0_24px_70px_-54px_color-mix(in_srgb, var(--color-background)_40%,transparent)] sm:p-8 lg:col-span-7">
              <div className="flex items-start gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-[var(--radius-card)] bg-violet/10 text-violet-deep"><QrCode size={20}/></span><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-deep">Secure attendance</p><h2 className="mt-1 font-display text-2xl font-bold">Scan event QR</h2><p className="mt-2 text-sm leading-relaxed text-ink/60">The signed token identifies the event. The app sends only that token; it does not send an event ID or student ID.</p></div></div>

              {status === "loading" || accountLoading ? <p role="status" className="mt-6 inline-flex items-center gap-2 text-sm text-ink/60"><LoaderCircle size={16} className="animate-spin"/>Checking your OSCode account...</p> : status === "unconfigured" ? <p role="alert" className="mt-6 rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-4 text-sm text-coral">Sign-in is not configured for this OSCode environment.</p> : status === "signed-out" ? <div className="mt-6"><button type="button" disabled={signInBusy} onClick={() => void signIn()} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-[var(--color-text)] disabled:opacity-50">{signInBusy ? <LoaderCircle size={15} className="animate-spin"/> : null}Sign in to check in<ArrowUpRight size={15}/></button>{signInError && <p role="alert" className="mt-3 text-sm text-coral">{signInError}</p>}</div> : authError ? <p role="alert" className="mt-6 rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-4 text-sm text-coral">{authError}</p> : <>
                <div className="mt-6 flex flex-wrap gap-3"><button type="button" disabled={scanBusy} onClick={() => { setScanFeedback(null); setScannerOpen(true); }} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-[var(--color-text)] transition hover:bg-violet-deep disabled:opacity-50"><QrCode size={17}/> Scan with camera</button><Link href="/profile" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-ink/15 px-5 text-sm font-semibold text-ink/70 hover:bg-ink/5">Profile settings<ArrowUpRight size={15}/></Link></div>
                {scannerOpen && <AttendanceScanner onToken={handleScannerToken} onClose={() => setScannerOpen(false)}/>}
              </>}

              {scanBusy && <p role="status" className="mt-4 inline-flex items-center gap-2 text-sm text-ink/55"><LoaderCircle size={15} className="animate-spin"/>Verifying the signed token...</p>}
              {currentScanFeedback?.kind === "result" && <div role="status" className="mt-5 rounded-[var(--radius-card)] border border-mint/35 bg-mint/10 p-4"><p className="inline-flex items-center gap-2 font-display text-lg font-bold"><CheckCircle2 size={19} className="text-[var(--color-accent)]"/>{currentScanFeedback.result.alreadyMarked ? "Attendance already recorded" : "Attendance marked"}</p><p className="mt-1 text-sm text-ink/65">{currentScanFeedback.result.alreadyMarked ? "Your existing check-in is confirmed." : currentScanFeedback.result.message}</p><p className="mt-2 text-xs text-ink/55">Marked at {formatDate(currentScanFeedback.result.markedAt)} · Attendance #{currentScanFeedback.result.attendanceId}</p></div>}
              {currentScanFeedback?.kind === "error" && <div role="alert" className="mt-5 rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-4 text-sm text-coral"><p>{currentScanFeedback.message}</p>{currentScanFeedback.code === "PROFILE_INCOMPLETE" && <Link href="/profile" className="mt-2 inline-flex items-center gap-1 font-bold underline">Complete your profile<ArrowUpRight size={13}/></Link>}</div>}
            </section>

            <section className="min-w-0 rounded-[2rem] border border-ink/10 bg-[var(--color-raised)] p-5 sm:p-7 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-deep">Your record</p><h2 className="mt-2 font-display text-2xl font-bold">Check an event</h2><p className="mt-2 text-sm leading-relaxed text-ink/60">Choose an event to check whether your attendance has been recorded.</p>
              <label className="mt-5 grid gap-1.5 text-xs font-semibold text-ink/60">Event<select value={selectedEventId ?? ""} onChange={(event) => chooseEvent(event.target.value)} disabled={eventsLoading || Boolean(eventsError)} className="min-h-11 rounded-[var(--radius-card)] border border-ink/15 bg-[var(--color-raised)] px-3 text-sm text-ink outline-none focus:border-violet focus:ring-2 focus:ring-violet/15 disabled:opacity-60"><option value="">{eventsLoading ? "Loading events..." : "Choose an event"}</option>{events.map((event) => <option key={event.eventId} value={event.eventId}>{event.title}</option>)}</select></label>
              {eventsError && <div className="mt-3 text-xs text-coral"><p role="alert">{eventsError}</p><button type="button" onClick={() => { setEventsLoading(true); setEventsError(null); setEventsRevision((current) => current + 1); }} className="mt-1 font-bold underline">Reload events</button></div>}
              {selectedEventId && status === "signed-out" && <p className="mt-5 rounded-[var(--radius-card)] bg-[var(--color-raised)] p-4 text-sm text-ink/60">Sign in to view your attendance record for this event.</p>}
              {selectedEventId && status === "unconfigured" && <p className="mt-5 rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-4 text-sm text-coral">Sign-in is not configured for this OSCode environment.</p>}
              {status === "authenticated" && selectedEventId && (!currentLookup || currentLookup.kind === "loading") && <p role="status" className="mt-5 inline-flex items-center gap-2 text-sm text-ink/55"><LoaderCircle size={15} className="animate-spin"/>Checking your record...</p>}
              {status === "authenticated" && currentLookup?.kind === "none" && <div className="mt-5 rounded-[var(--radius-card)] bg-[var(--color-raised)] p-4"><p className="font-semibold">No attendance record found</p><p className="mt-1 text-xs leading-relaxed text-ink/55">If you have registered for this event, scan the current QR code during the event.</p></div>}
              {status === "authenticated" && currentLookup?.kind === "error" && <p role="alert" className="mt-5 rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-4 text-sm text-coral">{currentLookup.message}</p>}
              {status === "authenticated" && currentLookup?.kind === "record" && <div className="mt-5 rounded-[var(--radius-card)] border border-mint/30 bg-mint/8 p-4"><p className="inline-flex items-center gap-2 font-display text-lg font-bold"><CheckCircle2 size={18} className="text-[var(--color-accent)]"/>Present</p><p className="mt-1 text-sm font-semibold">{currentLookup.attendance.eventTitle}</p><dl className="mt-3 grid gap-2 text-xs text-ink/60"><div><dt className="inline">Event date: </dt><dd className="inline">{formatDate(currentLookup.attendance.eventDate)}</dd></div><div><dt className="inline">Marked at: </dt><dd className="inline">{formatDate(currentLookup.attendance.markedAt)}</dd></div><div><dt className="inline">Attendance ID: </dt><dd className="inline">{currentLookup.attendance.attendanceId}</dd></div></dl></div>}
              {!selectedEventId && !eventsError && <p className="mt-5 inline-flex items-center gap-2 text-xs text-ink/50"><CalendarDays size={14}/>Your event record appears here after you choose an event.</p>}
            </section>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
