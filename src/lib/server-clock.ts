import { useSyncExternalStore } from "react";

// A student's device clock can be minutes off. The server decides when work opens, so the page follows the server's time.
const STEP_MS = 5_000;
const listeners = new Set<() => void>();
let offsetMs = 0;
let shown = 0;

/** Server time now; the device clock until the first answer arrives. */
export const serverNow = () => Date.now() + offsetMs;

/** Call only for answers no cache can hold (not a plain GET; a HEAD with cache "no-store" is fine): a stored one carries an old Date. */
export function noteServerDate(date: string | null) {
  const at = date ? Date.parse(date) : Number.NaN;
  if (Number.isNaN(at)) return;
  const next = at - Date.now();
  // The header has whole seconds: small differences are rounding and network, not a wrong clock.
  if (Math.abs(next - offsetMs) < 2_000) return;
  offsetMs = next;
  listeners.forEach((notify) => notify());
}

function snapshot() {
  const now = serverNow();
  if (Math.abs(now - shown) >= STEP_MS) shown = now;
  return shown;
}

let timer: ReturnType<typeof setInterval> | undefined;
function subscribe(notify: () => void) {
  listeners.add(notify);
  timer ??= setInterval(() => listeners.forEach((each) => each()), STEP_MS);
  return () => {
    listeners.delete(notify);
    if (listeners.size) return;
    clearInterval(timer);
    timer = undefined;
  };
}

/** Server time for rendering, moving on every 5 seconds, so a page left open sees work open by itself. */
export const useServerNow = () => useSyncExternalStore(subscribe, snapshot);
