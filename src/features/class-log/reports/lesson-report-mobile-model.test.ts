import { describe, expect, it } from "vitest";

import { period, week } from "../test/class-log-test-data";
import { assignLessons, dayDot, groupPeriods, lessonLines, lessonsLabel, pickedLessons, whenText } from "./lesson-report-mobile-model";

const two = [
  period({ periodNo: 1, date: "2026-11-12", actualPeriod: 10, lessonTitle: "Bài 7" }),
  period({ periodNo: 2, date: "2026-11-12", actualPeriod: 11, lessonTitle: null }),
];

describe("lesson report mobile model", () => {
  it("groups the periods of one event and day; a group with no period happened yet is upcoming", () => {
    const all = groupPeriods(week([...two, period({ eventId: "e2", date: "2026-11-13", happened: false })]));
    expect(all.map((g) => g.upcoming)).toEqual([false, true]);
    expect(dayDot(all, "2026-11-13")).toBe("none");
    expect(all[1]!.periods).toHaveLength(1);
    expect(whenText(all[0]!)).toBe("T5 12/11 · Tiết 1–2");
    expect(lessonLines(all[0]!)).toEqual(["T10 · Bài 7", "T11 · Chưa có trong KCT"]);
  });

  it("keeps every period of a group, happened or not; it is upcoming only when none happened", () => {
    const [group] = groupPeriods(week([two[0]!, { ...two[1]!, happened: false }]));
    expect(group).toMatchObject({ upcoming: false, confirmed: false });
    expect(group!.periods).toHaveLength(2);
  });

  it("can be reported from the start of the lesson, before any period has ended", () => {
    const all = groupPeriods(week([period({ happened: false }), period({ eventId: "e2", happened: false, started: false })]));
    expect(all.map((g) => g.started)).toEqual([true, false]);
  });

  it("is confirmed only when every period is, and late when any is", () => {
    const [group] = groupPeriods(week([{ ...two[0]!, status: "CONFIRMED", late: true }, two[1]!]));
    expect(group).toMatchObject({ confirmed: false, late: true });
  });

  it("colours the day dot: waiting beats late beats done, no class is none", () => {
    const done = groupPeriods(week([period({ date: "2026-11-09", status: "CONFIRMED" }), period({ eventId: "e3", date: "2026-11-10", status: "CONFIRMED", late: true }), ...two]));
    expect([dayDot(done, "2026-11-09"), dayDot(done, "2026-11-10"), dayDot(done, "2026-11-12"), dayDot(done, "2026-11-13")]).toEqual(["ok", "late", "miss", "none"]);
  });

  it("gives each period one lesson and the last period every lesson that remains", () => {
    expect(assignLessons([12, 13], 2)).toEqual([{ actualPeriod: 12, extraPeriods: [] }, { actualPeriod: 13, extraPeriods: [] }]);
    expect(assignLessons([14, 12, 13], 1)).toEqual([{ actualPeriod: 12, extraPeriods: [13, 14] }]);
    expect(assignLessons([12, 13, 14], 2)).toEqual([{ actualPeriod: 12, extraPeriods: [] }, { actualPeriod: 13, extraPeriods: [14] }]);
    // one lesson over two periods: both periods report it
    expect(assignLessons([12], 2)).toEqual([{ actualPeriod: 12, extraPeriods: [] }, { actualPeriod: 12, extraPeriods: [] }]);
    expect(lessonsLabel([12, 13])).toBe("T12, T13");
  });

  it("opens with every saved lesson of the slot and prints several lessons of one period", () => {
    const [group] = groupPeriods(week([period({ actualPeriod: 10, extraPeriods: [11, 12], lessonTitle: "Bài 7; Bài 8" })]));
    expect(pickedLessons(group!)).toEqual([10, 11, 12]);
    expect(lessonLines(group!)).toEqual(["T10, 11, 12 · Bài 7; Bài 8"]);
  });

  it("does not flag a back-filled slot as waiting", () => {
    const groups = groupPeriods(week([period({ date: "2026-11-09", backfilled: true })]));
    expect(dayDot(groups, "2026-11-09")).toBe("none");
  });
});
