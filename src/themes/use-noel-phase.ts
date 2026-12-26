import { useSyncExternalStore } from "react";

import { activeNoelPhase } from "@/domain/seasonal/noel-season";

const checks = new Set<() => void>();
let poll: ReturnType<typeof setInterval>;
let midnight: ReturnType<typeof setTimeout> | undefined;

function tick() {
  checks.forEach((check) => check());
  // Re-armed every time: a sleeping device delays timeouts.
  clearTimeout(midnight);
  if (checks.size) midnight = setTimeout(tick, new Date().setHours(24, 0, 0, 0) - Date.now());
}

/**
 * One clock for every season check: each minute, at the next local midnight (the year turns at 00:00, not up to a minute
 * late), when the tab comes back and when a preview starts or ends. A page left open must see a season start.
 */
export function subscribeSeasonClock(check: () => void) {
  checks.add(check);
  if (checks.size === 1) {
    poll = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", tick);
    addEventListener("season", tick);
    tick();
  }
  return () => {
    checks.delete(check);
    if (checks.size) return;
    clearInterval(poll);
    clearTimeout(midnight);
    document.removeEventListener("visibilitychange", tick);
    removeEventListener("season", tick);
  };
}

/** The Christmas phase for rendering: a page left open past midnight moves on, and starts or drops the season, by itself. */
export const useNoelPhase = () => useSyncExternalStore(subscribeSeasonClock, activeNoelPhase);
