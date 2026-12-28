"use client";

import { useEffect, useRef } from "react";

const GAME_SRC = "/rage-bait.html";

/**
 * Hosts the static rage-bait game (public/rage-bait.html) in a full-bleed
 * frame. Unmounting the frame discards its document, which stops the game's
 * requestAnimationFrame loop and removes every pointer/keyboard listener it
 * registered — nothing keeps ticking after the player leaves /play.
 */
export function PlayFrame() {
  const frameRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    // (Re)assign on every mount so React StrictMode's mount → unmount → mount
    // cycle in dev leaves the game loaded, not blank.
    if (frame.getAttribute("src") !== GAME_SRC) frame.src = GAME_SRC;
    return () => {
      // Force the frame document to unload immediately on route change so the
      // game loop and its listeners cannot outlive the page.
      frame.src = "about:blank";
    };
  }, []);

  return (
    <iframe
      ref={frameRef}
      src={GAME_SRC}
      title="rage-bait"
      className="h-full w-full flex-1 border-0 bg-black"
      allow="fullscreen"
    />
  );
}
