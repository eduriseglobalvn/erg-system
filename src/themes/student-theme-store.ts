import { useCallback, useEffect, useSyncExternalStore } from "react";
import { activeSeason } from "@/domain/seasonal/new-year-season";
import { activePreview } from "@/domain/seasonal/season-preview";
import { subscribeSeasonClock } from "./use-noel-phase";
import { ERG_SCHEME_IDS, type ErgActiveScheme, type ErgSchemeId } from "./erg-color-schemes";

/** What a student picks on "Tài khoản": one scheme, or "system" to follow the device's light/dark setting. */
export type StudentThemeChoice = ErgSchemeId | "system";

// This device keeps a copy per account so the scheme paints at once; the account copy on the server
// (useAccountStudentTheme) is the source of truth and follows the student to another device.
const KEY_PREFIX = "erg.student-theme.";

/** Seasonal weeks only: follow the clock, or hold the day or the evening art. Kept on this device, per account. */
export type NoelLook = "auto" | "day" | "evening";
const NOEL_KEY_PREFIX = "erg.student-noel-look.";

let active: ErgActiveScheme = "light";
let activeLook: NoelLook = "auto";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

function recall(prefix: string, accountId: string | undefined) {
  try {
    return accountId ? localStorage.getItem(prefix + accountId) : null;
  } catch {
    return null;
  }
}

/** Storage full or blocked: the choice still applies until the page reloads. */
function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Kept in memory only.
  }
}

export const isStudentThemeChoice = (value: unknown): value is StudentThemeChoice => value === "system" || ERG_SCHEME_IDS.includes(value as ErgSchemeId);

export function readStudentThemeChoice(accountId: string | undefined): StudentThemeChoice {
  // A preview never reads or writes what the account or the device stored.
  const stored = activePreview ? activePreview.scheme : recall(KEY_PREFIX, accountId);
  return isStudentThemeChoice(stored) ? stored : "light";
}

export function readNoelLook(accountId: string | undefined): NoelLook {
  const stored = activePreview ? activePreview.time : recall(NOEL_KEY_PREFIX, accountId);
  return stored === "day" || stored === "evening" ? stored : "auto";
}

/** "system" is light by day and "Tối ấm" when the device asks for dark. */
export function resolveStudentTheme(choice: StudentThemeChoice): ErgSchemeId {
  if (choice !== "system") return choice;
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "warm" : "light";
}

/** A season repaints the default look only: a student who chose another scheme keeps it. */
const seasonal = (id: ErgSchemeId): ErgActiveScheme => (id === "light" && activeSeason()) || id;

function setActiveScheme(next: ErgActiveScheme) {
  if (next === active) return;
  active = next;
  emit();
}

function setActiveLook(next: NoelLook) {
  if (next === activeLook) return;
  activeLook = next;
  emit();
}

/** The pick in force right now: "auto" everywhere except a signed-in student's portal. */
export function useNoelLook() {
  return useSyncExternalStore(subscribe, () => activeLook, () => "auto" as NoelLook);
}

/** The scheme the app is painted in right now: "light" everywhere except a signed-in student's portal. */
export function useActiveErgScheme() {
  return useSyncExternalStore(subscribe, () => active, () => "light" as ErgActiveScheme);
}

/**
 * Called once by the student shell: paints the portal in the account's scheme while it is mounted and gives the
 * picker its value and setter . No account (guest, teacher preview) means light.
 */
export function useStudentTheme(accountId: string | undefined) {
  const choice = useSyncExternalStore(subscribe, () => readStudentThemeChoice(accountId));

  const noelLook = useSyncExternalStore(subscribe, () => readNoelLook(accountId));

  const season = useSyncExternalStore(subscribeSeasonClock, activeSeason);

  // `season` repaints a portal left open when a season starts, ends or gives way to the next one.
  useEffect(() => {
    setActiveScheme(seasonal(accountId ? resolveStudentTheme(choice) : "light"));
    return () => setActiveScheme("light");
  }, [accountId, choice, season]);

  useEffect(() => {
    setActiveLook(readNoelLook(accountId));
    return () => setActiveLook("auto");
  }, [accountId]);

  const onNoelLookChange = useCallback(
    (next: NoelLook) => {
      if (!accountId) return;
      if (activePreview) activePreview.setTime(next);
      else remember(NOEL_KEY_PREFIX + accountId, next);
      // One emit: it repaints the look and the picker's stored value together.
      activeLook = next;
      emit();
    },
    [accountId],
  );

  const setChoice = useCallback(
    (next: StudentThemeChoice) => {
      if (!accountId) return;
      if (activePreview) activePreview.scheme = next;
      else remember(KEY_PREFIX + accountId, next);
      active = seasonal(resolveStudentTheme(next));
      emit();
    },
    [accountId],
  );

  return { choice, onChange: setChoice, noelLook, onNoelLookChange };
}

export type StudentThemeControls = ReturnType<typeof useStudentTheme>;
