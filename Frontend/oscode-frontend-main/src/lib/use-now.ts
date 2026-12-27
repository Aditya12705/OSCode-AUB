"use client";

import { useSyncExternalStore } from "react";

/**
 * Ticking clock that is null during prerender and updates every `tickMs`.
 * Uses an external store so `Date.now()` is never read during render.
 */
export function useNowMs(tickMs: number): number | null {
  return useSyncExternalStore(
    (onStoreChange) => {
      const id = window.setInterval(onStoreChange, tickMs);
      return () => window.clearInterval(id);
    },
    () => Math.floor(Date.now() / tickMs) * tickMs,
    () => null,
  );
}
