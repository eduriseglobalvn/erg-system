import { createElement, useSyncExternalStore, type ComponentType } from "react";

import { activeNoelPhase } from "@/domain/seasonal/noel-season";
import { prefersReducedMotion } from "@/lib/platform";

/** The overlay never stays longer than this, whatever the destination or a hidden tab does. */
const HANDOVER_MS = 1200;

// Held here rather than behind React.lazy: a Suspense reveal waits up to 300ms, long enough to show the route change.
let Overlay: ComponentType | null = null;
export const preloadNoelHandover = () => import("./noel-handover").then((module) => void (Overlay = module.default)).catch(() => undefined);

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

/** Call after a sign-in has succeeded. Does nothing outside Christmas, with reduced motion, or while one is running. */
export function startNoelHandover() {
  if (running || !activeNoelPhase() || prefersReducedMotion()) return;
  set(true);
  setTimeout(() => set(false), HANDOVER_MS);
}

export const useNoelHandover = () => useSyncExternalStore(subscribe, () => running);

/** Mounted once, above the routes. */
export function NoelHandoverHost() {
  return useNoelHandover() && Overlay ? createElement(Overlay) : null;
}
