"use client";

import { useEffect, useState } from "react";
import { Gamepad2, Shield, Zap } from "lucide-react";
import { GitSection } from "@/components/git-spine";
import { siteData } from "@/content/site-data";
import { isDevelopment } from "@/lib/content-gate";
import {
  getDevSampleScores,
  getTopScores,
  type LeaderboardEntry,
} from "@/lib/api/leaderboard";

/**
 * Merge Rush stage preview + account leaderboard for /play.
 * Restored from checkpoint 2bb4679 with a glowing commit node player (no robot)
 * and account-backed leaderboard (dev sample in development only).
 */
export function ArcadeSection() {
  const [scores, setScores] = useState<LeaderboardEntry[]>(() =>
    getDevSampleScores(5),
  );

  useEffect(() => {
    if (isDevelopment) return;
    let active = true;
    void getTopScores(5).then((entries) => {
      if (active) setScores(entries);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <GitSection id="arcade" tone="dark" branchLabel="feat/merge-rush">
      <div className="grid gap-8 rounded-[var(--radius-card)] border border-hairline-dark bg-surface p-6 sm:p-10 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-[var(--radius-card)] border border-hairline-dark bg-void px-3 py-1 font-mono text-xs text-cyan">
            <Gamepad2 size={14} aria-hidden />
            <span>3-LANE RUNNER · GLOWING COMMIT NODE</span>
          </div>

          <h2 className="mt-5 font-display text-statement font-semibold text-paper">
            Three branches. One glowing commit node.
          </h2>
          <p className="mt-3 max-w-[36rem] text-base leading-relaxed text-muted-dark">
            Switch between <span className="font-mono text-cyan">main</span>,{" "}
            <span className="font-mono text-cyan">feat</span>, and{" "}
            <span className="font-mono text-cyan">fix</span>. Collect commits,
            pick up Code Review shields, and dodge bugs and merge conflicts.
          </p>

          <dl className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-[var(--radius-card)] border border-hairline-dark bg-void p-3.5">
              <dt className="font-mono text-[0.7rem] text-cyan uppercase">
                Commits
              </dt>
              <dd className="mt-1 font-display text-lg font-semibold text-paper">
                +10 pts
              </dd>
            </div>
            <div className="rounded-[var(--radius-card)] border border-hairline-dark bg-void p-3.5">
              <dt className="inline-flex items-center gap-1 font-mono text-[0.7rem] text-cyan uppercase">
                <Shield size={12} aria-hidden /> Code Review
              </dt>
              <dd className="mt-1 font-display text-lg font-semibold text-paper">
                1-hit shield
              </dd>
            </div>
            <div className="rounded-[var(--radius-card)] border border-hairline-dark bg-void p-3.5">
              <dt className="inline-flex items-center gap-1 font-mono text-[0.7rem] text-hazard uppercase">
                <Zap size={12} aria-hidden /> Hazards
              </dt>
              <dd className="mt-1 font-display text-lg font-semibold text-paper">
                Bugs &amp; conflicts
              </dd>
            </div>
          </dl>

          <div className="mt-6 rounded-[var(--radius-card)] border border-hairline-dark bg-void p-4 font-mono text-xs text-muted-dark">
            <p className="text-paper">Controls</p>
            <p className="mt-1.5">{siteData.arcade.controlsDesktop}</p>
            <p className="mt-1">{siteData.arcade.controlsMobile}</p>
          </div>

          <p className="mt-5 inline-flex min-h-11 items-center rounded-full border border-hairline-dark bg-void px-4 font-mono text-xs text-cyan">
            Interactive Three.js runner ships in Phase 5 · Scores save to signed-in accounts
          </p>
        </div>

        <div className="grid gap-5 lg:col-span-5">
          {/* Static 3-branch track schematic (Phase 5 mounts Three.js runner) */}
          <div className="rounded-[var(--radius-card)] border border-hairline-dark bg-void p-5">
            <div className="flex items-center justify-between border-b border-hairline-dark pb-3 font-mono text-[0.7rem] text-muted-dark">
              <span>branches: main / feat / fix</span>
              <span>45–90s run</span>
            </div>

            <svg
              aria-label="Merge Rush three-branch track schematic with glowing commit node"
              role="img"
              viewBox="0 0 320 210"
              className="mt-4 w-full"
              fill="none"
            >
              {/* Three git lanes */}
              <line x1="70" y1="12" x2="70" y2="198" stroke="var(--color-border)" strokeWidth="2" />
              <line x1="160" y1="12" x2="160" y2="198" stroke="var(--color-accent)" strokeWidth="2" />
              <line x1="250" y1="12" x2="250" y2="198" stroke="var(--color-border)" strokeWidth="2" />

              {/* Commit pickups */}
              <circle cx="70" cy="52" r="8" fill="var(--color-background)" stroke="var(--color-accent)" strokeWidth="2.5" />
              <circle cx="160" cy="92" r="8" fill="var(--color-accent)" />

              {/* Code Review shield pickup */}
              <polygon
                points="250,64 260,70 260,82 250,88 240,82 240,70"
                fill="var(--color-background)"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Merge conflict hazard walls */}
              <rect x="44" y="118" width="52" height="14" rx="3" fill="var(--color-danger)" />
              <rect x="224" y="136" width="52" height="14" rx="3" fill="var(--color-danger)" />

              {/* Glowing commit node player on center branch */}
              <circle cx="160" cy="168" r="20" fill="var(--color-accent)" fillOpacity="0.14" />
              <circle cx="160" cy="168" r="13" fill="var(--color-surface)" stroke="var(--color-accent)" strokeWidth="2.5" />
              <circle cx="160" cy="168" r="5.5" fill="var(--color-accent)" />
            </svg>
          </div>

          <div className="rounded-[var(--radius-card)] border border-hairline-dark bg-void p-5">
            <div className="flex items-center justify-between border-b border-hairline-dark pb-3 font-mono text-[0.7rem] text-muted-dark">
              <span className="text-cyan">top scores</span>
              <span>name · score</span>
            </div>

            {scores.length > 0 ? (
              <ol className="mt-3 divide-y divide-hairline-dark">
                {scores.map((entry) => (
                  <li
                    key={entry.rank}
                    className="flex items-center justify-between gap-3 py-2 font-mono text-sm"
                  >
                    <span className="text-muted-dark">#{entry.rank}</span>
                    <span className="min-w-0 flex-1 truncate text-paper">
                      {entry.name}
                    </span>
                    <span className="font-semibold text-cyan tabular-nums">
                      {entry.score}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-3 text-sm text-muted-dark">
                Scores appear here once you sign in and save a run.
              </p>
            )}
            {isDevelopment && scores.length > 0 && (
              <p className="mt-3 border-t border-hairline-dark pt-3 font-mono text-[0.7rem] text-action">
                Dev sample scores — not shown in production
              </p>
            )}
          </div>
        </div>
      </div>
    </GitSection>
  );
}
