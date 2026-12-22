import { useCallback, useEffect, useSyncExternalStore } from "react";
import { activeNoelPhase } from "@/domain/seasonal/noel-season";
import { useNoelPhase } from "./use-noel-phase";
import { ERG_SCHEME_IDS, type ErgActiveScheme, type ErgSchemeId } from "./erg-color-schemes";

/** What a student picks on "Tài khoản": one scheme, or "system" to follow the device's light/dark setting. */
export type StudentThemeChoice = ErgSchemeId | "system";

// This device keeps a copy per account so the scheme paints at once; the account copy on the server
// (useAccountStudentTheme) is the source of truth and follows the student to another device.
const KEY_PREFIX = "erg.student-theme.";

/** Christmas weeks only: follow the clock, or hold the day or the evening art. Kept on this device, per account. */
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

function storage() {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Storage full or blocked: the choice still applies until the page reloads. */
function remember(key: string, value: string) {
  try {
    storage()?.setItem(key, value);
  } catch {
    // Kept in memory only.
  }
}

export const isStudentThemeChoice = (value: unknown): value is StudentThemeChoice => value === "system" || ERG_SCHEME_IDS.includes(value as ErgSchemeId);

export function readStudentThemeChoice(accountId: string | undefined): StudentThemeChoice {
  const stored = accountId ? storage()?.getItem(KEY_PREFIX + accountId) : null;
  return isStudentThemeChoice(stored) ? stored : "light";
}

export function readNoelLook(accountId: string | undefined): NoelLook {
  const stored = accountId ? storage()?.getItem(NOEL_KEY_PREFIX + accountId) : null;
  return stored === "day" || stored === "evening" ? stored : "auto";
}

/** "system" is light by day and "Tối ấm" when the device asks for dark. */
export function resolveStudentTheme(choice: StudentThemeChoice): ErgSchemeId {
  if (choice !== "system") return choice;
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "warm" : "light";
}

/** Christmas repaints the default look only: a student who chose another scheme keeps it. */
const seasonal = (id: ErgSchemeId): ErgActiveScheme => (id === "light" && activeNoelPhase() ? "noel" : id);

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
  const choice = useSyncExternalStore(subscribe, () => readStudentThemeChoice(accountId), () => "light" as StudentThemeChoice);

  const noelLook = useSyncExternalStore(subscribe, () => readNoelLook(accountId), () => "auto" as NoelLook);

  const phase = useNoelPhase();

  // `phase` repaints a portal left open when the season starts its next part or ends.
  useEffect(() => {
    setActiveScheme(seasonal(accountId ? resolveStudentTheme(choice) : "light"));
    return () => setActiveScheme("light");
  }, [accountId, choice, phase]);

  useEffect(() => {
    setActiveLook(readNoelLook(accountId));
    return () => setActiveLook("auto");
  }, [accountId]);

  const onNoelLookChange = useCallback(
    (next: NoelLook) => {
      if (!accountId) return;
      remember(NOEL_KEY_PREFIX + accountId, next);
      setActiveLook(next);
      emit();
    },
    [accountId],
  );

  const setChoice = useCallback(
    (next: StudentThemeChoice) => {
      if (!accountId) return;
      remember(KEY_PREFIX + accountId, next);
      setActiveScheme(seasonal(resolveStudentTheme(next)));
      emit();
    },
    [accountId],
  );

  return { choice, onChange: setChoice, noelLook, onNoelLookChange };
}

export type StudentThemeControls = ReturnType<typeof useStudentTheme>;
