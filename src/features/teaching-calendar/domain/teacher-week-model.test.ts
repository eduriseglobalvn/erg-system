import { describe, expect, it } from "vitest";

import { classTonesOf, createTeacherCalendarInput, currentOrNext, eventBox, hourRange, leaveDays, monthWeeks, queryRange, shiftAnchor, visibleDays, weekSchoolOf } from "./teacher-week-model";

describe("teacher week model", () => {
  it("numbers the week by the school of its first period still on", () => {
    const event = (schoolId: string, startAt: string, status: "PUBLISHED" | "CANCELLED" = "PUBLISHED") => ({ schoolId, startAt, status });
    expect(weekSchoolOf([event("b", "2026-12-31T06:00:00Z"), event("a", "2026-12-29T06:00:00Z"), event("c", "2026-12-28T06:00:00Z", "CANCELLED")])).toBe("a");
    expect(weekSchoolOf([])).toBe("");
  });

  it("lays periods out like the board: 1.1 px per minute under a 20 px head", () => {
    expect(eventBox({ endTime: "14:15", startTime: "13:30" }, 420)).toEqual({ height: 45 * 1.1 - 2, top: 20 + (810 - 420) * 1.1 });
  });

  it("keeps 07:00-17:00 and widens by whole hours around real periods", () => {
    expect(hourRange([{ endTime: "10:45", startTime: "10:00" }])).toEqual({ end: 1020, start: 420 });
    expect(hourRange([{ endTime: "19:30", startTime: "06:30" }])).toEqual({ end: 1200, start: 360 });
  });

  it("uses Monday to Saturday for the week and ranges per view", () => {
    expect(visibleDays("week", "2026-11-14")).toEqual(["2026-11-09", "2026-11-10", "2026-11-11", "2026-11-12", "2026-11-13", "2026-11-14"]);
    expect(queryRange("day", "2026-11-12")).toEqual({ from: "2026-11-12", to: "2026-11-12" });
    expect(queryRange("month", "2026-11-12")).toEqual({ from: "2026-10-26", to: "2026-12-05" });
    expect(monthWeeks("2026-11-12")).toHaveLength(6);
  });

  it("shifts by day, week and month", () => {
    expect(shiftAnchor("day", "2026-11-12", -1)).toBe("2026-11-11");
    expect(shiftAnchor("week", "2026-11-12", 1)).toBe("2026-11-19");
    expect(shiftAnchor("month", "2026-12-12", 1)).toBe("2027-01-01");
  });

  it("expands only approved leave requests into days", () => {
    const days = leaveDays([
      { fromDate: "2026-11-09", part: "FULL", status: "APPROVED", toDate: "2026-11-10", type: "LEAVE" },
      { fromDate: "2026-11-11", status: "PENDING", type: "LEAVE" },
      { fromDate: "2026-11-12", status: "APPROVED", type: "WFH" },
    ], "2026-11-10", "2026-11-14");
    expect([...days.keys()]).toEqual(["2026-11-10"]);
  });

  it("gives each class one colour in name order, whatever order its lessons come in", () => {
    const tones = classTonesOf([{ classId: "c", className: "10/1" }, { classId: "b", className: "6/4" }, { classId: "a", className: "6/1" }, { classId: "b", className: "6/4" }]);
    expect([...tones]).toEqual([["a", "blue"], ["b", "green"], ["c", "orange"]]);
  });

  it("picks the running lesson, else the next one, and skips cancelled ones", () => {
    const at = (id: string, startAt: string, endAt: string, status = "PUBLISHED") => ({ endAt, id, startAt, status }) as never as { endAt: string; id: string; startAt: string; status: "PUBLISHED" };
    const list = [at("later", "2026-11-09T03:00:00Z", "2026-11-09T04:00:00Z"), at("off", "2026-11-09T00:30:00Z", "2026-11-09T02:30:00Z", "CANCELLED"), at("now", "2026-11-09T01:00:00Z", "2026-11-09T02:00:00Z")];
    expect(currentOrNext(list, new Date("2026-11-09T01:30:00Z"))?.id).toBe("now");
    expect(currentOrNext(list, new Date("2026-11-09T02:10:00Z"))?.id).toBe("later");
    expect(currentOrNext(list, new Date("2026-11-09T05:00:00Z"))).toBeUndefined();
  });

  it("also asks for cancelled periods so leave/holiday periods are drawn struck through", () => {
    expect(createTeacherCalendarInput("t", "week", "2026-11-12")).toMatchObject({ from: "2026-11-09", statuses: ["PUBLISHED", "CANCELLED"], to: "2026-11-14" });
  });
});
