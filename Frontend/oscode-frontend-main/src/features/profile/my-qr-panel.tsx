"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { getMyPersonalQr } from "@/lib/api/profiles";

type QrState =
  | { kind: "loading" }
  | { kind: "ready"; value: string; issuedAt?: string }
  | { kind: "unavailable" };

/**
 * Personal attendance QR for the signed-in member.
 * A QR is shown only when the service returns a real personal code.
 */
export function MyQrPanel({ enabled }: { enabled: boolean }) {
  const [state, setState] = useState<QrState>(() =>
    enabled ? { kind: "loading" } : { kind: "unavailable" },
  );

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void getMyPersonalQr()
      .then((result) => {
        if (!active) return;
        const codeValue = result?.token?.trim();
        if (codeValue) {
          setState({
            kind: "ready",
            value: codeValue,
            issuedAt: result.issuedAt,
          });
        } else {
          setState({ kind: "unavailable" });
        }
      })
      .catch(() => {
        if (active) setState({ kind: "unavailable" });
      });
    return () => {
      active = false;
    };
  }, [enabled]);

  const issuedLabel =
    state.kind === "ready" &&
    state.issuedAt &&
    Number.isFinite(Date.parse(state.issuedAt))
      ? new Intl.DateTimeFormat("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }).format(new Date(state.issuedAt))
      : null;

  return (
    <section
      id="my-qr"
      aria-label="My attendance QR"
      className="border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
    >
      <p className="font-mono text-[0.62rem] tracking-[0.16em] text-[var(--color-accent)] uppercase">
        My attendance QR
      </p>

      {state.kind === "loading" && (
        <div role="status" className="mt-4 animate-pulse">
          <div className="mx-auto size-44 border border-[var(--color-border)] bg-[var(--color-accent-soft)]" />
          <p className="mt-3 text-center text-xs text-[var(--color-muted)]">
            Loading your QR…
          </p>
        </div>
      )}

      {state.kind === "ready" && (
        <>
          <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
            Show this to the chapter team at check-in.
          </p>
          <div className="mx-auto mt-4 grid w-fit place-items-center bg-[var(--color-raised)] p-3">
            <QRCodeSVG value={state.value} size={176} />
          </div>
          <p className="mt-3 text-center font-mono text-[0.6rem] tracking-[0.08em] text-[var(--color-muted)] uppercase">
            {issuedLabel ? `Issued ${issuedLabel}` : "Personal check-in code"}
          </p>
        </>
      )}

      {state.kind === "unavailable" && (
        <>
          <p className="mt-2 text-sm leading-relaxed text-[var(--color-text)]">
            Attendance QR coming soon.
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted)]">
            Your personal check-in code will appear here once it is available.
          </p>
        </>
      )}
    </section>
  );
}
