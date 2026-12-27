import { describe, expect, it } from "vitest";

import { newYearDate, newYearDaysLeft, newYearTarget } from "./new-year-date";
import { newYearPhase } from "./new-year-season";
import { activeNewYearTheme, newYearTheme } from "./new-year-theme";
import { setSeasonPreview } from "./season-preview";

const dec = (day: number) => new Date(2026, 11, day, 0, 30);
const jan = (day: number) => new Date(2027, 0, day, 0, 30);

describe("newYearPhase", () => {
  it("counts down 27-31/12, greets 1-3/1 and is off otherwise", () => {
    expect([26, 27, 28, 29, 31].map((day) => newYearPhase(dec(day)))).toEqual([null, "countdown", "countdown", "countdown", "countdown"]);
    expect([1, 3, 4].map((day) => newYearPhase(jan(day)))).toEqual(["day", "day", null]);
  });
});

it.each([
  [dec(26), null, "thuyen"],
  [dec(27), "countdown", "thuyen"],
  [dec(29), "countdown", "thuyen"],
  [dec(30), "countdown", "thuyen"],
  [dec(31), "countdown", "thuyen"],
  [jan(1), "day", "thuyen"],
  [jan(2), "day", "mai"],
  [jan(3), "day", "san"],
  [jan(4), null, "thuyen"],
])("picks phase and theme for %s", (date, phase, theme) => {
  expect([newYearPhase(date), newYearTheme(date)]).toEqual([phase, theme]);
});

it("changes theme at midnight", () => {
  expect([new Date(2027, 0, 1, 23, 59), jan(2), new Date(2027, 0, 2, 23, 59), jan(3)].map((date) => newYearTheme(date))).toEqual(["thuyen", "mai", "mai", "san"]);
});

it("wears a previewed January day whatever the date", () => {
  const worn = [1, 2, 3, 31].map((date) => {
    setSeasonPreview({ event: "tet", phase: date > 3 ? "countdown" : "day", date, time: null, setTime: () => {} }, (url) => url);
    return activeNewYearTheme();
  });
  setSeasonPreview(null, (url) => url);
  expect(worn).toEqual(["thuyen", "mai", "san", "thuyen"]);
});

it("welcomes the same year on both sides of midnight", () => {
  expect([new Date(2026, 11, 31, 23, 59), new Date(2027, 0, 1)].map(newYearTarget)).toEqual([2027, 2027]);
});

it("counts calendar days, and reads as 30/12 out of season", () => {
  expect([dec(27), new Date(2026, 11, 29, 23, 59), dec(30), dec(31)].map(newYearDaysLeft)).toEqual([5, 3, 2, 1]);
  expect([dec(23), jan(2), new Date(2026, 5, 1)].map(newYearDaysLeft)).toEqual([2, 2, 2]);
});

it("shows today in season, the prototype's day out of it, and a preview's day either way", () => {
  const shown = (phase: "countdown" | "day", now: Date, day?: number) => newYearDate(phase, now, day).toDateString();
  expect(shown("countdown", dec(31))).toBe(new Date(2026, 11, 31).toDateString());
  expect(shown("day", jan(2))).toBe(new Date(2027, 0, 2).toDateString());
  expect(shown("countdown", dec(23))).toBe(new Date(2026, 11, 30).toDateString());
  expect(shown("day", dec(23))).toBe(new Date(2027, 0, 1).toDateString());
  for (const day of [1, 2, 3]) expect(shown("day", dec(23), day)).toBe(new Date(2027, 0, day).toDateString());
  expect(shown("countdown", jan(2), 31)).toBe(new Date(2026, 11, 31).toDateString());
});
