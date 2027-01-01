/* Dates the New Year art prints. Apart from new-year-season so only the lazy seasonal chunks carry it. */
import { LUNAR_NEW_YEAR, lunarOffset } from "./lunar-new-year";
import { newYearPhase, type NewYearPhase } from "./new-year-season";
import { activePreview } from "./season-preview";

/** The year being welcomed: the next one, except in January where it has already begun. */
export const newYearTarget = (date: Date) => date.getFullYear() + (date.getMonth() === 0 ? 0 : 1);

/** Calendar days to 1 January, for the countdown. Forced outside 27-31/12 it reads as 30/12. */
export const newYearDaysLeft = (date: Date) => (date.getMonth() === 11 && date.getDate() >= 27 ? 32 - date.getDate() : 2);

/** The day the calendar shows: the preview's, else today in season, else the prototype's (30/12, 1/1). */
export function newYearDate(phase: NewYearPhase, now: Date, shown = activePreview?.date) {
  const target = newYearTarget(now);
  if (activePreview?.event === "tet-am") {
    // The coming lunar new year, or the one whose days these are.
    const first = LUNAR_NEW_YEAR.find((day) => now.getTime() < day.getTime() + 3 * 86_400_000) ?? LUNAR_NEW_YEAR.at(-1)!;
    return new Date(first.getFullYear(), first.getMonth(), first.getDate() + activePreview.date);
  }
  if (lunarOffset(now) !== null && !activePreview) return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (shown) return phase === "day" ? new Date(target, 0, shown) : new Date(target - 1, 11, shown);
  if (newYearPhase(now) === phase) return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return phase === "day" ? new Date(target, 0, 1) : new Date(target - 1, 11, 30);
}
