import { useEffect, useLayoutEffect, useState } from "react";

import { prefersReducedMotion } from "@/lib/platform";
import { ROLL_MS } from "@/themes/erg-seasonal-noel-train";

const KEY = "erg.noel-done.";
const WAIT_MS = 500;
const FINALE_MS = 4000;

/** Returns the count seen last time (null on a first visit or without storage) and remembers the new one. */
function swapSeen(accountId: string, done: number): number | null {
  try {
    const seen = sessionStorage.getItem(KEY + accountId);
    sessionStorage.setItem(KEY + accountId, String(done));
    return seen === null ? null : Number(seen);
  } catch {
    return null;
  }
}

/**
 * Coming back with more work handed in: the train waits at the old count, then rolls on as the new lamps light.
 * Reaching the last stop this way plays the finale once.
 */
export function useNoelProgress(accountId: string, done: number, complete: boolean, ready: boolean) {
  const [from, setFrom] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const [finale, setFinale] = useState(false);

  useLayoutEffect(() => {
    if (!ready) return;
    const seen = swapSeen(accountId, done);
    if (seen !== null && done > seen && !prefersReducedMotion()) setFrom(seen);
  }, [accountId, done, ready]);

  useEffect(() => {
    if (from === null) return;
    const id = setTimeout(() => {
      setFrom(null);
      setRolling(true);
    }, WAIT_MS);
    return () => clearTimeout(id);
  }, [from]);

  useEffect(() => {
    if (!rolling) return;
    const id = setTimeout(() => {
      setRolling(false);
      if (complete) setFinale(true);
    }, ROLL_MS);
    return () => clearTimeout(id);
  }, [rolling, complete]);

  useEffect(() => {
    if (!finale) return;
    const id = setTimeout(() => setFinale(false), FINALE_MS);
    return () => clearTimeout(id);
  }, [finale]);

  return { shownDone: from ?? done, waiting: from !== null, rolling, finale };
}
