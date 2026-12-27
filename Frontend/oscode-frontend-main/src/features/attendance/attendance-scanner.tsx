"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, LoaderCircle, X } from "lucide-react";

type ZoomRange = { min: number; max: number; step: number; value: number };

export function AttendanceScanner({
  onToken,
  onClose,
  hint = "Hold the current OSCode event QR inside the frame.",
}: {
  onToken: (token: string) => void;
  onClose: () => void;
  hint?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const zoomTrack = useRef<MediaStreamTrack | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(true);
  const [zoom, setZoom] = useState<ZoomRange | null>(null);

  useEffect(() => {
    let active = true;
    let controls: { stop: () => void } | null = null;
    let decoded = false;
    const video = videoRef.current;

    if (!video || !navigator.mediaDevices?.getUserMedia) {
      setError("Camera scanning is unavailable in this browser. Check camera permission or try another browser.");
      setStarting(false);
      return;
    }

    void import("@zxing/browser").then(async ({ BrowserQRCodeReader }) => {
      if (!active) return;
      const reader = new BrowserQRCodeReader(undefined, {
        delayBetweenScanAttempts: 200,
        delayBetweenScanSuccess: 250,
      });
      const scannerControls = await reader.decodeFromConstraints(
        {
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            frameRate: { ideal: 30, max: 60 },
          },
        },
        video,
        (result) => {
          if (!result || !active || decoded) return;
          decoded = true;
          controls?.stop();
          onToken(result.getText());
        },
      );
      controls = scannerControls;
      const track = (video.srcObject as MediaStream | null)?.getVideoTracks()[0] ?? null;
      zoomTrack.current = track;
      if (track?.getCapabilities && active) {
        try {
          const capabilities = track.getCapabilities() as MediaTrackCapabilities & {
            zoom?: { min: number; max: number; step?: number };
            focusMode?: string[];
          };
          const settings = track.getSettings() as MediaTrackSettings & { zoom?: number };
          if (capabilities.zoom && capabilities.zoom.max > capabilities.zoom.min) {
            setZoom({
              min: capabilities.zoom.min,
              max: capabilities.zoom.max,
              step: capabilities.zoom.step && capabilities.zoom.step > 0 ? capabilities.zoom.step : 0.1,
              value: settings.zoom ?? capabilities.zoom.min,
            });
          }
          if (capabilities.focusMode?.includes("continuous")) {
            void track.applyConstraints({ advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet] }).catch(() => undefined);
          }
        } catch {
          // Optional focus and zoom features must not prevent QR scanning.
        }
      }
      if (active) setStarting(false);
      else scannerControls.stop();
    }).catch((cause: unknown) => {
      if (active) {
        setError(cause instanceof Error ? cause.message : "The camera could not be started. Check camera permission and try again.");
        setStarting(false);
      }
    });

    return () => {
      active = false;
      zoomTrack.current = null;
      controls?.stop();
    };
  }, [onToken]);

  function adjustZoom(value: number) {
    const track = zoomTrack.current;
    if (!track) return;
    setZoom((current) => current ? { ...current, value } : current);
    void track.applyConstraints({ advanced: [{ zoom: value } as MediaTrackConstraintSet] }).catch(() => undefined);
  }

  return (
    <section className="fixed inset-0 z-[100] flex h-dvh w-screen flex-col overflow-hidden bg-void text-paper" aria-label="QR attendance scanner">
      <div className="relative z-10 flex shrink-0 items-center justify-between border-b border-hairline-dark bg-void/90 px-4 pb-3 pt-[max(env(safe-area-inset-top),.75rem)] backdrop-blur sm:px-6">
        <p className="inline-flex items-center gap-2 text-sm font-semibold"><Camera size={16} className="text-cyan"/> Camera scanner</p>
        <button type="button" onClick={onClose} aria-label="Close QR scanner" className="grid size-11 place-items-center rounded-full border border-hairline-dark bg-surface text-paper hover:border-cyan"><X size={20}/></button>
      </div>
      <div className="relative min-h-0 flex-1 bg-void">
        <video ref={videoRef} autoPlay muted playsInline aria-label="Camera view for the OSCode attendance QR code" className="absolute inset-0 size-full object-cover" />
        {starting && !error && <div role="status" className="absolute inset-0 grid place-items-center bg-void/75 text-sm"><span className="inline-flex items-center gap-2"><LoaderCircle size={16} className="animate-spin"/> Starting camera...</span></div>}
        <div aria-hidden className="pointer-events-none absolute inset-[8%] rounded-[var(--radius-card)] border-2 border-action shadow-[0_0_0_999px_color-mix(in_srgb, var(--color-muted)_35%,transparent)] sm:inset-[10%]" />
        {zoom && <label className="absolute inset-x-5 bottom-5 mx-auto flex max-w-md items-center gap-3 rounded-[var(--radius-card)] border border-hairline-dark bg-void/85 px-4 py-3 text-xs font-semibold text-paper backdrop-blur sm:inset-x-8"><span className="shrink-0">Zoom {zoom.value.toFixed(1)}×</span><input aria-label="Camera zoom" type="range" min={zoom.min} max={zoom.max} step={zoom.step} value={zoom.value} onChange={(event) => adjustZoom(Number(event.target.value))} className="min-w-0 flex-1 accent-action"/></label>}
        {error && <p role="alert" className="absolute inset-x-4 bottom-5 mx-auto max-w-xl rounded-[var(--radius-card)] border border-hazard/40 bg-void/90 p-4 text-sm text-hazard backdrop-blur sm:inset-x-8">{error}</p>}
      </div>
      <p className="relative z-10 shrink-0 border-t border-hairline-dark bg-void/90 px-4 pb-[max(env(safe-area-inset-bottom),.75rem)] pt-3 text-center font-mono text-xs text-muted-dark backdrop-blur sm:px-6">{hint}</p>
    </section>
  );
}
