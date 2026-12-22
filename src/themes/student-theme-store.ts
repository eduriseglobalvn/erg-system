import { useCallback, useEffect, useSyncExternalStore } from "react";
import { activeNoelPhase } from "@/domain/seasonal/noel-season";
import { ERG_SCHEME_IDS, type ErgActiveScheme, type ErgSchemeId } from "./erg-color-schemes";

/** What a student picks on "Tài khoản": one scheme, or "system" to follow the device's light/dark setting. */
export type StudentThemeChoice = ErgSchemeId | "system";

// This device keeps a copy per account so the scheme paints at once; the account copy on the server
// (useAccountStudentTheme) is the source of truth and follows the student to another device.
const KEY_PREFIX = "erg.student-theme.";

let active: ErgActiveScheme = "light";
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

export const isStudentThemeChoice = (value: unknown): value is StudentThemeChoice => value === "system" || ERG_SCHEME_IDS.includes(value as ErgSchemeId);

export function readStudentThemeChoice(accountId: string | undefined): StudentThemeChoice {
  const stored = accountId ? storage()?.getItem(KEY_PREFIX + accountId) : null;
  return isStudentThemeChoice(stored) ? stored : "light";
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

  useEffect(() => {
    setActiveScheme(seasonal(accountId ? resolveStudentTheme(choice) : "light"));
    return () => setActiveScheme("light");
  }, [accountId, choice]);

  const setChoice = useCallback(
    (next: StudentThemeChoice) => {
      if (!accountId) return;
      try {
        storage()?.setItem(KEY_PREFIX + accountId, next);
      } catch {
        // Storage full or blocked: the choice still applies until the page reloads.
      }
      setActiveScheme(seasonal(resolveStudentTheme(next)));
      emit();
    },
    [accountId],
  );

  return { choice, onChange: setChoice };
}

