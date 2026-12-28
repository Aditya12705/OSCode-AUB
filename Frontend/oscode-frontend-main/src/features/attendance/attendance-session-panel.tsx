"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { compactQr } from "./qr-wire";
import { QRCodeSVG } from "qrcode.react";
import { LoaderCircle, QrCode, RotateCcw, ShieldCheck, Square, Play } from "lucide-react";
import { ApiError } from "@/lib/api/client";
import type { EventStatus } from "@/lib/api/event-types";
import { createOrGetAttendanceSession, getCurrentAttendanceToken, setAttendanceSessionActive, type AttendanceSession } from "@/lib/api/attendance";

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", second: "2-digit" }).format(date);
}

export function AttendanceSessionPanel({ eventId, eventStatus }: { eventId: number; eventStatus: EventStatus }) {
  const projector = useRef<HTMLDialogElement>(null);
  const [session, setSession] = useState<AttendanceSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const qrValue = session?.code
    ? new URL("/a/" + session.code, window.location.origin).href
    : compactQr(session?.token || "");

  const refreshToken = useCallback(async () => {
    try {
      const current = await getCurrentAttendanceToken(eventId);
      setSession(current);
      setError(null);
      return current;
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "The current QR token could not be loaded.";
      setError(message);
      if (cause instanceof ApiError && cause.status === 409) {
        setSession((current) => current ? { ...current, active: false } : null);
      }
      return null;
    }
  }, [eventId]);

  useEffect(() => {
    if (!session?.active) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const current = await getCurrentAttendanceToken(eventId);
        if (active) {
          setSession(current);
          setError(null);
        }
      } catch (cause) {
        if (active) {
          setError(cause instanceof Error ? cause.message : "The current QR token could not be refreshed.");
          if (cause instanceof ApiError && cause.status === 409) setSession((current) => current ? { ...current, active: false } : null);
        }
      } finally {
        if (active) timer = setTimeout(() => void poll(), 2000);
      }
    }
    timer = setTimeout(() => void poll(), 2000);
    return () => { active = false; clearTimeout(timer); };
  }, [eventId, session?.active, session?.sessionId]);

  async function openSession() {
    setBusy(true);
    setError(null);
    setStatusMessage(null);
    try {
      const current = await createOrGetAttendanceSession(eventId);
      setSession(current);
      setStatusMessage("Attendance session is active. The QR token refreshes automatically.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The attendance session could not be opened.");
    } finally {
      setBusy(false);
    }
  }

  async function resumeSession() {
    setBusy(true);
    setError(null);
    setStatusMessage(null);
    try {
      await setAttendanceSessionActive(eventId, true);
      const current = await refreshToken();
      if (current) setStatusMessage("Attendance session resumed with a fresh QR token.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The attendance session could not be resumed.");
    } finally {
      setBusy(false);
    }
  }

  async function endSession() {
    if (!session || !window.confirm("End the shared attendance session for this event?")) return;
    setBusy(true);
    setError(null);
    setStatusMessage(null);
    try {
      await setAttendanceSessionActive(eventId, false);
      setSession({ ...session, active: false, token: "" });
      setStatusMessage("Attendance session ended. The displayed QR code is no longer usable.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The attendance session could not be ended.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-[1.75rem] border border-ink/10 bg-[var(--color-surface)] text-ivory shadow-[0_24px_70px_-48px_color-mix(in_srgb, var(--color-background)_60%,transparent)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] px-5 py-4 sm:px-6">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-lime">Live check-in</p><h3 className="mt-1 font-display text-xl font-bold">Attendance QR session</h3></div>
        {eventStatus === "PUBLISHED" && session?.active && <span className="inline-flex items-center gap-2 rounded-full bg-lime/15 px-3 py-1.5 text-xs font-bold text-lime"><span className="size-2 animate-pulse rounded-full bg-lime"/> Session active</span>}
      </div>

      <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(13rem,.7fr)] lg:items-center">
        <div>
          <p className="max-w-xl text-sm leading-relaxed text-ivory/70">{session?.code ? "Students can use their phone camera. The link changes every 30 seconds. Keep the session open while students finish signing in and completing their profiles." : "Open the session to display the rotating check-in QR."}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {eventStatus !== "PUBLISHED" ? <p className="text-sm text-ivory/60">Publish the event before starting its attendance QR session.</p> : !session ? <button type="button" disabled={busy} onClick={() => void openSession()} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-lime px-4 text-sm font-bold text-ink disabled:opacity-50">{busy ? <LoaderCircle size={15} className="animate-spin"/> : <QrCode size={16}/>} Open attendance session</button> : !session.active ? <button type="button" disabled={busy} onClick={() => void resumeSession()} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-lime px-4 text-sm font-bold text-ink disabled:opacity-50">{busy ? <LoaderCircle size={15} className="animate-spin"/> : <Play size={15}/>} Resume session</button> : <>
              <button type="button" className="min-h-11 rounded-full bg-lime px-5 text-sm font-bold text-ink" onClick={() => {
                const dialog = projector.current;
                if (!dialog) return;
                dialog.showModal();
                void dialog.requestFullscreen?.().catch(() => undefined);
              }}>Project QR</button>
              <dialog ref={projector} aria-label="Project attendance QR"
                className="fixed inset-0 m-auto h-dvh max-h-none w-screen max-w-none bg-white p-0 text-black backdrop:bg-white"
                onClose={() => { if (document.fullscreenElement === projector.current && document.fullscreenElement) void document.exitFullscreen(); }}>
                <div className="grid h-full place-items-center">
                  {error ? <p>Refreshing connection…</p> :
                    <QRCodeSVG value={qrValue} size={1024} level="M" marginSize={4}
                      style={{width: "min(100vw, 100dvh)", height: "min(100vw, 100dvh)"}} />}
                  <button type="button" className="absolute right-1 top-1 rounded-full border bg-white px-2 py-1 text-sm"
                    onClick={() => projector.current?.close()}>Close</button>
                </div>
              </dialog>
              <button type="button" disabled={busy} onClick={() => void refreshToken()} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--color-border)] px-4 text-sm font-semibold text-ivory/85 hover:bg-[var(--color-text)]/8 disabled:opacity-50"><RotateCcw size={15}/> Refresh token</button>
              <button type="button" disabled={busy} onClick={() => void endSession()} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-coral/35 px-4 text-sm font-semibold text-coral hover:bg-coral/10 disabled:opacity-50"><Square size={13}/> End session</button>
            </>}
          </div>
          {session && <dl className="mt-5 grid gap-2 text-xs text-ivory/60 sm:grid-cols-2"><div><dt className="inline">Session: </dt><dd className="inline break-all font-mono">{session.sessionId}</dd></div><div><dt className="inline">Token issued: </dt><dd className="inline">{formatDate(session.tokenIssuedAt)}</dd></div><div><dt className="inline">Token expires: </dt><dd className="inline">{formatDate(session.tokenExpiresAt)}</dd></div><div><dt className="inline">Event: </dt><dd className="inline">{session.eventId}</dd></div></dl>}
        </div>
        <div className="grid min-h-56 place-items-center rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-accent-soft)] p-5">
          {eventStatus === "PUBLISHED" && session?.active ? <div className="text-center"><div className="mx-auto grid size-[min(68vw,16rem)] place-items-center rounded-[var(--radius-card)] bg-[var(--color-raised)] p-2 sm:size-64"><QRCodeSVG value={qrValue} size={232} level="M" marginSize={4} title={`OSCode attendance QR for event ${eventId}`} className="size-full"/></div><p className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-lime"><ShieldCheck size={14}/> {session.code ? "Scan with your phone camera" : "Scan in OSCode"}</p></div> : <div className="max-w-xs text-center"><span className="mx-auto grid size-12 place-items-center rounded-[var(--radius-card)] bg-[var(--color-accent-soft)] text-ivory/60"><QrCode size={22}/></span><p className="mt-3 text-sm font-semibold">{eventStatus !== "PUBLISHED" ? "Event not published" : session ? "Session ended" : "No active QR session"}</p><p className="mt-1 text-xs leading-relaxed text-ivory/50">{eventStatus !== "PUBLISHED" ? "Publish the event to enable its attendance QR." : "Start the attendance session after the event begins to show the current check-in code."}</p></div>}
        </div>
      </div>
      {statusMessage && <p role="status" className="border-t border-[var(--color-border)] px-5 py-3 text-sm text-lime sm:px-6">{statusMessage}</p>}
      {error && <p role="alert" className="border-t border-coral/20 bg-coral/10 px-5 py-3 text-sm text-coral sm:px-6">{error}</p>}
    </section>
  );
}
