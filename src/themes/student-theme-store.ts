import { useCallback, useEffect, useSyncExternalStore } from "react";
import { ERG_SCHEME_IDS, type ErgSchemeId } from "./erg-color-schemes";

/** What a student picks on "Tài khoản": one scheme, or "system" to follow the device's light/dark setting. */
export type StudentThemeChoice = ErgSchemeId | "system";

// shortcut: the choice is kept per account on this device only; it follows the student to another device once the
// backend stores it on the account (owner rule 11/12/2026), which must land before the picker opens to students.
const KEY_PREFIX = "erg.student-theme.";
const PICKER_FLAG = "erg.student-theme.preview";

let active: ErgSchemeId = "light";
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

const isChoice = (value: unknown): value is StudentThemeChoice => value === "system" || ERG_SCHEME_IDS.includes(value as ErgSchemeId);

export function readStudentThemeChoice(accountId: string | undefined): StudentThemeChoice {
  const stored = accountId ? storage()?.getItem(KEY_PREFIX + accountId) : null;
  return isChoice(stored) ? stored : "light";
}

/** "system" is light by day and "Tối ấm" when the device asks for dark. */
export function resolveStudentTheme(choice: StudentThemeChoice): ErgSchemeId {
  if (choice !== "system") return choice;
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "warm" : "light";
}

function setActiveScheme(next: ErgSchemeId) {
  if (next === active) return;
  active = next;
  emit();
}

/** The scheme the app is painted in right now: "light" everywhere except a signed-in student's portal. */
export function useActiveErgScheme() {
  return useSyncExternalStore(subscribe, () => active, () => "light" as ErgSchemeId);
}

/**
 * Called once by the student shell: paints the portal in the account's scheme while it is mounted and gives the
 * picker its value and setter (`pickerOpen` says whether to show it). No account (guest, teacher preview) means light.
 */
export function useStudentTheme(accountId: string | undefined) {
  const choice = useSyncExternalStore(subscribe, () => readStudentThemeChoice(accountId), () => "light" as StudentThemeChoice);

  useEffect(() => {
    setActiveScheme(accountId ? resolveStudentTheme(choice) : "light");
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
      setActiveScheme(resolveStudentTheme(next));
      emit();
    },
    [accountId],
  );

  return { choice, onChange: setChoice, pickerOpen: studentThemePickerEnabled() };
}

/** The picker stays hidden in production until every student screen follows the scheme; QA opts in per browser. */
function studentThemePickerEnabled() {
  return import.meta.env.DEV || storage()?.getItem(PICKER_FLAG) === "1";
}
