"use client";

import { useEffect, useRef, useState } from "react";
import { DecodeHintType } from "@zxing/library";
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
  const callback = useRef(onToken);
  useEffect(() => { callback.current = onToken; }, [onToken]);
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
      const reader = new BrowserQRCodeReader(new Map([[DecodeHintType.TRY_HARDER, true]]));
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
      let timer = 0;
      const scannerControls = { stop() {
        window.clearTimeout(timer);
        stream.getTracks().forEach(track => track.stop());
        if (video.srcObject === stream) video.srcObject = null;
      }};
      controls = scannerControls;
      if (!active) return scannerControls.stop();
      video.srcObject = stream;
      await video.play();
      if (!active) return scannerControls.stop();
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Camera image processing unavailable.");
      let pass = 0;
      function scan() {
        if (!active || decoded || !video || !ctx) return;
        const w = video.videoWidth, h = video.videoHeight;
        const scale = [1, 2, 4][pass++ % 3];
        const cw = scale === 1 ? w : Math.min(w,h) / scale;
        const ch = scale === 1 ? h : cw;
        if (cw && ch) {
          const ratio = scale === 1 ? Math.min(1, 1600 / Math.max(w,h)) : 720 / cw;
          canvas.width = Math.round(cw * ratio);
          canvas.height = Math.round(ch * ratio);
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(video, (w-cw)/2, (h-ch)/2, cw, ch, 0, 0, canvas.width, canvas.height);
          let value = "";
          try { value = reader.decodeFromCanvas(canvas).getText(); } catch { /* Try another crop. */ }
          if (value) {
            decoded = true;
            scannerControls.stop();
            callback.current(value);
            return;
          }
        }
        timer = window.setTimeout(scan, 110);
      }
      timer = window.setTimeout(scan, 100);
      const track = stream.getVideoTracks()[0];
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
      controls?.stop();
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
  }, []);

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
      <p className="relative z-10 shrink-0 border-t border-hairline-dark bg-void/90 px-4 pb-[max(env(safe-area-inset-bottom),.75rem)] pt-3 text-center font-mono text-xs text-muted-dark backdrop-blur sm:px-6">{hint} Center distant codes and hold steady. Use zoom if available.</p>
    </section>
  );
}
