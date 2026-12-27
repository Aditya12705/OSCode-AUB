"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Camera, CheckCircle2, LoaderCircle, QrCode, UserCheck } from "lucide-react";
import { scanPersonalQr, type PersonalQrScanResult } from "@/lib/api/attendance";

const AttendanceScanner = dynamic(
  () =>
    import("@/features/attendance/attendance-scanner").then(
      (module) => module.AttendanceScanner,
    ),
  {
    ssr: false,
    loading: () => (
      <p role="status" className="mt-3 text-xs text-ink/60">
        Loading camera scanner…
      </p>
    ),
  },
);

const inputClass =
  "min-h-11 w-full rounded-[var(--radius-card)] border border-ink/15 bg-[var(--color-raised)] px-3.5 text-sm text-ink outline-none transition focus:border-violet focus:ring-2 focus:ring-violet/15 disabled:opacity-60";

/**
 * Admin scan screen for a member's personal QR.
 * Matches the existing admin workspace styling; the rest of /admin is untouched.
 */
export function AdminQrScanPanel({
  eventId,
  onMarked,
}: {
  eventId: number;
  onMarked: () => void;
}) {
  const [scannerOpen, setScannerOpen] = useState(false);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PersonalQrScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submitToken(raw: string) {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const next = await scanPersonalQr(eventId, trimmed);
      setResult(next);
      setToken("");
      onMarked();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The QR could not be checked in.");
    } finally {
      setBusy(false);
    }
  }

  function handleScanned(scanned: string) {
    setScannerOpen(false);
    void submitToken(scanned);
  }

  return (
    <section className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-5 sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-violet-deep">
        Personal QR check-in
      </p>
      <h3 className="mt-2 font-display text-xl font-bold">Scan a member QR</h3>
      <p className="mt-2 text-sm leading-relaxed text-ink/60">
        Scan the member&apos;s personal QR from their profile, or paste the token.
        After a scan you see their name and photo.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setScannerOpen(true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-[var(--color-text)]"
        >
          <Camera size={16} /> Open camera scanner
        </button>
      </div>

      <form
        className="mt-4 flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void submitToken(token);
        }}
      >
        <label className="grid min-w-52 flex-1 gap-1.5 text-xs font-semibold text-ink/60">
          QR token
          <input
            className={`${inputClass} font-mono text-xs`}
            value={token}
            onChange={(event) => setToken(event.target.value)}
            placeholder="Paste personal QR token"
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <button
          type="submit"
          disabled={busy || !token.trim()}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/12 px-4 text-sm font-bold disabled:opacity-50"
        >
          {busy ? <LoaderCircle size={15} className="animate-spin" /> : <QrCode size={16} />}
          Check in
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-3 rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-3 text-sm text-coral">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-4 flex items-center gap-4 rounded-[var(--radius-card)] border border-mint/25 bg-mint/8 p-4">
          <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-full border border-ink/10 bg-[var(--color-raised)]">
            {result.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={result.photoUrl}
                alt={`${result.studentName} profile photo`}
                className="size-full object-cover"
              />
            ) : (
              <UserCheck size={20} className="text-ink" />
            )}
          </span>
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 font-display text-base font-bold">
              <CheckCircle2 size={16} /> {result.studentName}
            </p>
            <p className="mt-1 text-xs text-ink/60">
              {result.alreadyMarked
                ? "Already checked in for this event."
                : result.message || "Checked in."}
            </p>
          </div>
        </div>
      )}

      {scannerOpen && (
        <AttendanceScanner
          onToken={handleScanned}
          onClose={() => setScannerOpen(false)}
          hint="Hold the member's personal OSCode QR inside the frame."
        />
      )}
    </section>
  );
}
