import { createElement, useSyncExternalStore, type ComponentType } from "react";

import { activeSeason, softImport } from "@/domain/seasonal/new-year-season";
import { prefersReducedMotion } from "@/lib/platform";

/** The overlay never stays longer than this, whatever the destination or a hidden tab does. */
const HANDOVER_MS = 1200;

// Held here rather than behind React.lazy: a Suspense reveal waits up to 300ms, long enough to show the route change.
let Overlay: ComponentType | null = null;
/** Fetches the overlay of the season in force; which one it is stays out of the shell. */
export const preloadNoelHandover = () =>
  activeSeason()
    ? softImport(() => import("./season-handover")).then(async (module) => void (Overlay = await module.fetchSeasonHandover())).catch(() => undefined)
    : Promise.resolve();

let running = false;
const listeners = new Set<() => void>();
const set = (next: boolean) => {
  running = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** Call after a sign-in has succeeded. Does nothing out of season, with reduced motion, or while one is running. */
export function startNoelHandover() {
  if (running || !activeSeason() || prefersReducedMotion()) return;
  set(true);
  setTimeout(() => set(false), HANDOVER_MS);
}

export const useNoelHandover = () => useSyncExternalStore(subscribe, () => running);

/** Mounted once, above the routes. */
export function NoelHandoverHost() {
  return useNoelHandover() && Overlay ? createElement(Overlay) : null;
}
