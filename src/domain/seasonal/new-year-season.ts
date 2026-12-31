import { lunarOffset } from "./lunar-new-year";
import { activeNoelPhase } from "./noel-season";
import { activePreview } from "./season-preview";

export type NewYearPhase = "countdown" | "day";

/** Local dates, every year: countdown 27-31/12 (from 5 days before the day, as for Christmas), greeting 1-3/1. */
export function newYearPhase(date: Date): NewYearPhase | null {
  const month = date.getMonth();
  const day = date.getDate();
  if (month === 11 && day >= 27) return "countdown";
  return month === 0 && day <= 3 ? "day" : null;
}

export const activeNewYearPhase = () => (activePreview ? (activePreview.event === "tet" ? activePreview.phase : null) : newYearPhase(new Date()));

/** Tết Nguyên Đán: admin, teacher and sign-in pages only, so it is apart from the phase students and popups read. */
function lunarPhase(): NewYearPhase | null {
  if (activePreview) return activePreview.event === "tet-am" ? activePreview.phase : null;
  const offset = lunarOffset(new Date());
  return offset === null ? null : offset < 0 ? "countdown" : "day";
}

export const activeStaffPhase = () => activeNewYearPhase() ?? lunarPhase();

/** A Tet chunk that fails to load falls back to the plain look, so main.tsx must not reload the page for it. */
export const softChunks = { loading: 0 };

export async function softImport<T>(load: () => Promise<T>): Promise<T> {
  softChunks.loading++;
  try {
    return await load();
  } finally {
    softChunks.loading--;
  }
}

export type Season = "noel" | "new-year";

export const activeSeason = (): Season | null => (activeNoelPhase() ? "noel" : activeNewYearPhase() ? "new-year" : null);

/*
 * The greeting is owed once after every sign-in. A successful sign-in (or the redirect that starts one) marks it,
 * the popup spends it as it opens. A ten-minute cookie on .erg.edu.vn, so a sign-in finished on the auth host is
 * still owed where it lands; it carries no personal data.
 */
const OWED = "erg-ny-greet";
let owedHere = false;

function mark(value: string, seconds: number) {
  const domain = /(^|\.)erg\.edu\.vn$/.test(location.hostname) ? ";domain=.erg.edu.vn" : "";
  document.cookie = `${OWED}=${value};path=/;max-age=${seconds};samesite=lax${domain}${location.protocol === "https:" ? ";secure" : ""}`;
}

export function oweGreeting() {
  if (activeNewYearPhase() !== "day") return;
  owedHere = true;
  mark("1", 600);
}

export const greetingOwed = () => owedHere || document.cookie.includes(`${OWED}=1`);

/** Also on sign-out: nobody else gets the previous person's greeting. */
export function greetingShown() {
  owedHere = false;
  mark("", 0);
}
