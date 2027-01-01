/* The only door to the three Tet themes: one lazy chunk per part and theme. */
import { useCallback, useState, useSyncExternalStore } from "react";

import { softImport } from "@/domain/seasonal/new-year-season";
import { activeNewYearTheme, activeStaffTheme, type NewYearTheme } from "@/domain/seasonal/new-year-theme";
import { subscribeSeasonClock } from "@/themes/use-noel-phase";

import type { NewYearPartName, NewYearParts } from "./types";

const FILES = import.meta.glob<{ default: unknown }>("./{thuyen,mai,san}/{login,student-banner,staff-banner,greeting,chrome,quiz,leave}.tsx");

/** null: the chunk failed; the next mount asks again. */
const loaded = new Map<string, unknown>();
const pending = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
const file = (part: NewYearPartName, theme: NewYearTheme) => `./${theme}/${part}.tsx`;

export function loadPart(part: NewYearPartName, theme: NewYearTheme | null = activeNewYearTheme()): Promise<void> {
  if (!theme || loaded.get(file(part, theme))) return Promise.resolve();
  const path = file(part, theme);
  let job = pending.get(path);
  if (!job) {
    job = softImport(FILES[path]!).then((module) => module.default, () => null).then((value) => {
      loaded.set(path, value);
      pending.delete(path);
      listeners.forEach((notify) => notify());
    });
    pending.set(path, job);
  }
  return job;
}

/** The part if it is here: undefined while loading, null out of season or when it failed. */
export function peekPart<P extends NewYearPartName>(part: P, theme: NewYearTheme | null = activeNewYearTheme()) {
  return (theme ? loaded.get(file(part, theme)) : null) as NewYearParts[P] | null | undefined;
}

/** For the sign-in screen, which also dresses for Tết Nguyên Đán. */
export const loadStaffPart = (part: NewYearPartName) => loadPart(part, activeStaffTheme());

/** Today's theme's part, fetched when first asked for. At midnight the old one stays until the new one is here. */
export function usePart<P extends NewYearPartName>(part: P, source = activeNewYearTheme) {
  // Changes at midnight with the calendar.
  const theme = useSyncExternalStore(subscribeSeasonClock, source);
  const subscribe = useCallback(
    (notify: () => void) => {
      listeners.add(notify);
      void loadPart(part, theme);
      return () => void listeners.delete(notify);
    },
    [part, theme],
  );
  const value = useSyncExternalStore(subscribe, () => peekPart(part, theme));
  const [shown, setShown] = useState<typeof value>(() => value);
  if (value !== undefined && value !== shown) setShown(() => value);
  return value === undefined && theme ? shown : value;
}
