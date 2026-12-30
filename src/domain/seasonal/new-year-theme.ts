/* Which of the three Tet themes a day wears. Apart from new-year-season so only the lazy seasonal chunks carry it. */
import { activeNewYearPhase, activeStaffPhase } from "./new-year-season";
import { activePreview } from "./season-preview";

export type NewYearTheme = "thuyen" | "mai" | "san";

/**
 * Every day of the season wears the apricot blossom: the owner picked that look on 27/12/2026 over the boats
 * (27/12-1/1) and the yard (3/1), whose folders stay for the fireworks art and a later year.
 */
export function newYearTheme(_date: Date): NewYearTheme {
  return "mai";
}

// A preview's `date` 1-3 is January, 29-31 December; the year is not read.
function shownDate() {
  const day = activePreview?.date;
  return day ? new Date(2027, day <= 3 ? 0 : 11, day) : new Date();
}

export const activeNewYearTheme = () => (activeNewYearPhase() ? newYearTheme(shownDate()) : null);
/** For admin, teacher and sign-in pages, which also dress for Tết Nguyên Đán. */
export const activeStaffTheme = () => (activeStaffPhase() ? newYearTheme(shownDate()) : null);
