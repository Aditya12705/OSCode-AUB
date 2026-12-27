"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { siteData } from "@/content/site-data";
import { redesignPalette } from "@/lib/tokens";
import { useAuth } from "@/features/auth/auth-provider";
import { useNowMs } from "@/lib/use-now";

function withAlpha(hex: string, alpha: number) {
  const value = hex.replace("#", "");
  return `rgba(${parseInt(value.slice(0, 2), 16)}, ${parseInt(value.slice(2, 4), 16)}, ${parseInt(value.slice(4, 6), 16)}, ${alpha})`;
}


function computeCommitHash(name: string): string {
  const clean = name.trim() || "first-commit";
  let hash = 2166136261;
  for (let i = 0; i < clean.length; i += 1) {
    hash ^= clean.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(7, "0").slice(0, 7);
}

function formatCommitDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

async function exportCommitPng(displayName: string, hash: string, dateLabel: string) {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Near-black ink background
  ctx.fillStyle = redesignPalette.void;
  ctx.fillRect(0, 0, width, height);

  // Fine 48px grid
  ctx.strokeStyle = withAlpha(redesignPalette.textDark, 0.05);
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Git branch spine
  const spineX = 150;
  ctx.strokeStyle = redesignPalette.cyan;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(spineX, 120);
  ctx.lineTo(spineX, height - 120);
  ctx.stroke();

  // Glowing commit node
  ctx.fillStyle = redesignPalette.cyan;
  ctx.beginPath();
  ctx.arc(spineX, 560, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = withAlpha(redesignPalette.cyan, 0.35);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(spineX, 560, 42, 0, Math.PI * 2);
  ctx.stroke();

  // Branch ref
  ctx.fillStyle = redesignPalette.cyan;
  ctx.font = "500 30px monospace";
  ctx.fillText(siteData.hero.branchLabel, 210, 200);

  // Commit message
  ctx.fillStyle = redesignPalette.mutedDark;
  ctx.font = "500 26px monospace";
  ctx.fillText("COMMIT", 210, 380);

  ctx.fillStyle = redesignPalette.paper;
  const safeName = displayName.trim() || siteData.join.cardPlaceholderName;
  ctx.font = "700 76px sans-serif";
  ctx.fillText(safeName.slice(0, 22), 210, 490, width - 300);

  // Hash + date chip
  ctx.fillStyle = redesignPalette.action;
  ctx.font = "600 30px monospace";
  ctx.fillText(`commit ${hash}`, 210, 700);

  ctx.fillStyle = redesignPalette.mutedDark;
  ctx.font = "500 28px monospace";
  ctx.fillText(dateLabel, 210, 760);

  // Footer
  ctx.strokeStyle = redesignPalette.hairlineDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(150, height - 220);
  ctx.lineTo(width - 150, height - 220);
  ctx.stroke();

  ctx.fillStyle = redesignPalette.paper;
  ctx.font = "600 34px sans-serif";
  ctx.fillText(
    "Your first commit starts here.",
    150,
    height - 140,
  );
  ctx.fillStyle = redesignPalette.mutedDark;
  ctx.font = "500 26px monospace";
  ctx.fillText(siteData.brand.chapter, 150, height - 92);

  const link = document.createElement("a");
  link.download = `oscode-commit-${hash}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

/**
 * Interactive commit preview + 1080x1350 PNG export.
 * Replaces the cancelled member card. The name appears live as a commit
 * with a deterministic hash and today's date.
 */
export function CommitImage({
  name,
  onNameChange,
}: {
  name: string;
  onNameChange: (value: string) => void;
}) {
  const { profile } = useAuth();
  const [exporting, setExporting] = useState(false);

  const effectiveName = name || profile?.fullName || "";
  const displayName =
    effectiveName.trim() || siteData.join.cardPlaceholderName;
  const hash = computeCommitHash(displayName);
  const nowMs = useNowMs(60000);
  const dateLabel = nowMs === null ? "" : formatCommitDate(new Date(nowMs));

  async function handleDownload() {
    setExporting(true);
    try {
      await exportCommitPng(
        displayName,
        hash,
        dateLabel || formatCommitDate(new Date()),
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="grid gap-6">
      <div className="mx-auto w-full max-w-[24rem] rounded-[var(--radius-card)] border border-hairline-dark bg-surface p-5 text-paper sm:p-6">
        <div className="flex items-center justify-between gap-2 border-b border-hairline-dark pb-3 font-mono text-xs">
          <span className="text-cyan">{siteData.hero.branchLabel}</span>
          <span className="text-muted-dark">{dateLabel}</span>
        </div>

        <div className="relative mt-6 pl-6">
          <span
            aria-hidden
            className="absolute top-1 bottom-4 left-2 w-px bg-cyan/50"
          />
          <span
            aria-hidden
            className="absolute top-2 left-2 size-3 -translate-x-1/2 rounded-full border-2 border-cyan bg-cyan"
          />
          <p className="font-mono text-[0.7rem] tracking-[0.06em] text-muted-dark uppercase">
            New commit
          </p>
          <p className="mt-1 min-h-[2.5rem] break-words font-display text-3xl leading-tight font-semibold text-paper">
            {displayName}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="rounded-[var(--radius-card)] border border-hairline-dark bg-void px-2.5 py-1 text-action">
              commit {hash}
            </span>
          </div>
        </div>

        <p className="mt-6 border-t border-hairline-dark pt-4 text-sm leading-relaxed text-muted-dark">
          Your first commit starts here.
        </p>
      </div>

      <div className="mx-auto grid w-full max-w-[24rem] gap-3">
        <label className="grid gap-1.5 font-mono text-xs text-muted-dark">
          <span>Your name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            maxLength={32}
            placeholder={profile?.fullName || siteData.join.cardPlaceholderName}
            className="min-h-11 w-full rounded-[var(--radius-card)] border border-hairline-dark bg-surface px-3.5 font-sans text-sm text-paper placeholder:text-muted-dark/60 focus:border-cyan focus:outline-none"
          />
        </label>

        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={exporting}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--color-text)] px-5 text-sm font-semibold text-[var(--color-background)] transition-colors hover:bg-[var(--color-background)] disabled:opacity-60"
        >
          <Download size={16} aria-hidden />
          <span>
            {exporting ? "Rendering PNG…" : siteData.join.downloadLabel}
          </span>
        </button>
      </div>
    </div>
  );
}