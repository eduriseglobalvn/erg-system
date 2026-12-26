/* The nights with fireworks, in Vietnam time whatever the device zone, and who has watched them. */
import { newYearTarget } from "./new-year-date";
import { activePreview } from "./season-preview";

export type Eve = { id: string; at: number; until: number; words: string[]; title: string };

/** How long before midnight counts as "before": time to ask the server the time and fetch the show. */
const EARLY = 60 * 60_000;

/** 00:00 on 1 January in Vietnam is 17:00 UTC on 31 December; people are asked until the end of 3 January. */
const solar = (year: number): Eve => ({
  id: `${year}-01-01`,
  at: Date.UTC(year - 1, 11, 31, 17),
  until: Date.UTC(year, 0, 3, 17),
  words: [String(year)],
  title: `Chúc mừng năm mới ${year}`,
});

export function eveAt(now: number): (Eve & { state: "before" | "after" }) | null {
  const year = new Date(now).getUTCFullYear();
  const eve = [solar(year), solar(year + 1)].find((e) => now >= e.at - EARLY && now < e.until);
  return eve ? { ...eve, state: now < eve.at ? "before" : "after" } : null;
}

/** For previews on an ordinary day: the New Year coming up (in January, the one just welcomed). */
export function previewEve() {
  return eveAt(solar(newYearTarget(new Date())).at)!;
}

const key = (id: string) => `erg-eve-${id}`;
const accounts = (id: string) => JSON.parse(localStorage.getItem(key(id)) ?? "[]") as string[];

/** Signed out ("") it is remembered for this tab only, and handed to the first account that asks. */
export function markEveSeen(id: string, accountId: string) {
  if (activePreview) return;
  try {
    if (!accountId) sessionStorage.setItem(key(id), "1");
    else localStorage.setItem(key(id), JSON.stringify([...new Set([...accounts(id), accountId])]));
  } catch {
    // Storage blocked: the worst case is being asked again.
  }
}

export function eveSeen(id: string, accountId: string): boolean {
  if (activePreview) return false;
  try {
    if (accountId && accounts(id).includes(accountId)) return true;
    if (!sessionStorage.getItem(key(id))) return false;
    if (accountId) {
      markEveSeen(id, accountId);
      sessionStorage.removeItem(key(id));
    }
    return true;
  } catch {
    return false;
  }
}
