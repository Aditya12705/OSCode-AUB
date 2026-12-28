import type { Metadata } from "next";
import Link from "next/link";
import { siteData } from "@/content/site-data";
import { PlayFrame } from "./play-frame";

export const metadata: Metadata = {
  title: "rage-bait",
  description: siteData.arcade.summary,
};

/**
 * The game owns the whole screen: the site navbar is hidden for /play and no
 * footer is rendered here. The back link sits in a slim strip above the frame
 * so it never covers any part of the game.
 */
export default function PlayPage() {
  return (
    <main
      id="main"
      className="fixed inset-0 z-0 flex flex-col overflow-hidden bg-black"
    >
      <div className="flex h-9 shrink-0 items-center px-2 sm:px-3">
        <Link
          href="/"
          aria-label="Back to OSCode home"
          className="nav-link-glow inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[var(--color-border)] px-3 font-mono text-[0.6rem] font-semibold tracking-[0.16em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
        >
          <span aria-hidden>←</span> Back
        </Link>
      </div>
      <PlayFrame />
    </main>
  );
}
