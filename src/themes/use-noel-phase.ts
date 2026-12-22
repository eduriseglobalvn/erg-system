import { useSyncExternalStore } from "react";

import { activeNoelPhase } from "@/domain/seasonal/noel-season";

/** Re-checks every minute and when the tab comes back; out of season nothing runs. */
export function subscribeNoelClock(check: () => void) {
  if (!activeNoelPhase()) return () => undefined;
  const id = setInterval(check, 60_000);
  document.addEventListener("visibilitychange", check);
  return () => {
    clearInterval(id);
    document.removeEventListener("visibilitychange", check);
  };
}

/** The Christmas phase for rendering: a page left open past midnight moves on, and drops the season, by itself. */
export const useNoelPhase = () => useSyncExternalStore(subscribeNoelClock, activeNoelPhase);
