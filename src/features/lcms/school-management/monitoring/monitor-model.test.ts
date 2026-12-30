import { describe, expect, it } from "vitest";

import { change, niceTop, percent, quality, qualityLevel, qualityTrend, sumWeeks } from "./monitor-model";
import type { MonitorWeek } from "./training-monitor-api";

const EMPTY = sumWeeks([]);
const week = (values: Partial<MonitorWeek>): MonitorWeek => ({ ...EMPTY, ...values });

describe("training monitor model", () => {
  it("weighs scores, participation, attendance and lesson logs 40/25/20/15", () => {
    const full = week({ assigned: 10, done: 8, scoreSum: 560, scored: 8, turns: 20, excused: 1, absent: 1, lessons: 4, lessonsOnTime: 3 });
    expect(quality(full)).toBeCloseTo(0.4 * 70 + 0.25 * 80 + 0.2 * 90 + 0.15 * 75);
  });

  it("judges a school on the parts it has, and not at all without work", () => {
    expect(quality(week({ assigned: 10, done: 10, scoreSum: 900, scored: 10 }))).toBeCloseTo((0.4 * 90 + 0.25 * 100) / 0.65);
    expect(quality(week({ turns: 20, lessons: 4, lessonsOnTime: 4 }))).toBeNull();
  });

  it("compares weeks on the parts the latest one has", () => {
    const before = week({ assigned: 10, done: 8, scoreSum: 560, scored: 8 });
    const now = week({ ...before, turns: 20, absent: 10 });
    // Attendance joined only now: the week before is another formula, not a fall.
    expect(qualityTrend([before, now])).toEqual([null, quality(now)]);
    // Attendance stopped: both weeks are judged without it.
    expect(qualityTrend([now, before])).toEqual([quality(before), quality(before)]);
    expect(qualityTrend([week({}), week({ turns: 3 })])).toEqual([null, null]);
  });

  it("reads the level from the rounded figure", () => {
    expect([79.6, 79.4, 73.5, 73.4, null].map(qualityLevel)).toEqual(["good", "fair", "fair", "review", "none"]);
  });

  it("keeps an empty week apart from zero", () => {
    expect(percent(0, 0)).toBeNull();
    expect(percent(0, 4)).toBe(0);
    expect(change(null, 5, true)).toBeNull();
  });

  it("says whether a change is good news", () => {
    expect(change(12, 10, true)).toEqual({ good: true, text: "+2,0" });
    expect(change(12, 10, false)).toEqual({ good: false, text: "+2,0" });
    expect(change(10, 10, true)).toEqual({ good: null, text: "không đổi" });
  });

  it("adds weeks up and rounds an axis up", () => {
    expect(sumWeeks([week({ done: 2, late: 1 }), week({ done: 3 })])).toMatchObject({ done: 5, late: 1 });
    expect([3, 9, 13, 97, 250].map(niceTop)).toEqual([4, 12, 16, 100, 320]);
  });
});
