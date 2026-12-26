/* Which of the three Tet themes a day wears. Apart from new-year-season so only the lazy seasonal chunks carry it. */
import { activeNewYearPhase } from "./new-year-season";
import { activePreview } from "./season-preview";

export type NewYearTheme = "thuyen" | "mai" | "san";

/** 29/12-1/1 boats, 2/1 apricot blossom, 3/1 the yard. */
export function newYearTheme(date: Date): NewYearTheme {
  const day = date.getMonth() === 0 ? date.getDate() : 0;
  return day === 2 ? "mai" : day === 3 ? "san" : "thuyen";
}

// A preview's `date` 1-3 is January, 29-31 December; the year is not read.
function shownDate() {
  const day = activePreview?.date;
  return day ? new Date(2027, day <= 3 ? 0 : 11, day) : new Date();
}

export const activeNewYearTheme = () => (activeNewYearPhase() ? newYearTheme(shownDate()) : null);
