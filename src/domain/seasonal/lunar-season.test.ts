import { afterEach, expect, it, vi } from "vitest";

import { activeNewYearPhase, activeStaffPhase } from "./new-year-season";
import { setSeasonPreview, type SeasonPreview } from "./season-preview";

const at = (...parts: [number, number, number, number?, number?, number?]) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(...parts) });
const preview = (event: SeasonPreview["event"], phase: SeasonPreview["phase"]) => setSeasonPreview({ event, phase, date: 0, time: null, setTime: () => {} }, (url) => url);

afterEach(() => {
  vi.useRealTimers();
  setSeasonPreview(null, (url) => url);
});

it("decorates staff pages and sign-in only, from 25 Chạp to mùng 3, by the calendar", () => {
  at(2027, 0, 31, 23, 59);
  expect(activeStaffPhase()).toBeNull();
  at(2027, 1, 1);
  expect([activeStaffPhase(), activeNewYearPhase()]).toEqual(["countdown", null]);
  at(2027, 1, 8, 23, 59);
  expect([activeStaffPhase(), activeNewYearPhase()]).toEqual(["day", null]);
  at(2027, 1, 9);
  expect(activeStaffPhase()).toBeNull();
});

it("follows event=tet-am on any day, leaving the student season alone", () => {
  at(2026, 11, 30);
  preview("tet-am", "countdown");
  expect([activeStaffPhase(), activeNewYearPhase()]).toEqual(["countdown", null]);
});
