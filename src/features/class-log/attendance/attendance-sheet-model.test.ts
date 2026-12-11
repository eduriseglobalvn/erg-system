import { describe, expect, it } from "vitest";

import { sheetRows, totalsRows } from "./attendance-export";
import { attendanceTotals, buildAttendanceSheet, monthRange, rangeOfYear, weekStartsBetween } from "./attendance-sheet-model";

const p = (date: string, periodNo: number, over: Record<string, unknown> = {}) => ({
  absentees: [],
  date,
  eventId: "e1",
  happened: true,
  periodNo,
  subjectId: "s1",
  subjectName: "Tin học",
  ...over,
});

describe("attendance sheet", () => {
  it("covers every week of the month", () => {
    expect(monthRange("2026-11-19")).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(monthRange("2028-02-10").to).toBe("2028-02-29");
    expect(weekStartsBetween("2026-11-01", "2026-11-30")).toEqual(["2026-10-26", "2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23", "2026-11-30"]);
  });

  it("groups this subject's periods by week and marks x/K/P", () => {
    const sheet = buildAttendanceSheet(
      [
        p("2026-11-12", 2, { absentees: [{ excused: true, shortName: "B", studentId: "b" }] }),
        p("2026-11-04", 1, { absentees: [{ excused: false, shortName: "A", studentId: "a" }] }),
        p("2026-11-12", 2), // duplicate from an overlapping week fetch
        p("2026-11-05", 3, { subjectId: "other" }),
        p("2026-10-30", 1), // outside the month
        p("2026-11-19", 1, { happened: false }),
      ],
      [{ id: "a", name: "An" }, { id: "b", name: "Bình" }],
      { from: "2026-11-01", subjectId: "s1", subjectName: "Tin học", to: "2026-11-30" },
    );
    expect(sheet.columns.map((c) => c.date)).toEqual(["2026-11-04", "2026-11-12", "2026-11-19"]);
    expect(sheet.weeks.map((w) => [w.weekStart, w.columns.length])).toEqual([["2026-11-02", 1], ["2026-11-09", 1], ["2026-11-16", 1]]);
    expect(sheet.rows[0]).toMatchObject({ absentUnexcused: 1, marks: ["K", "x", ""] });
    expect(sheet.rows[1]).toMatchObject({ absentExcused: 1, marks: ["x", "P", ""] });
  });

  it("takes every subject's periods when no subject is named", () => {
    const sheet = buildAttendanceSheet([p("2026-11-04", 1), p("2026-11-05", 3, { subjectId: "other", subjectName: "STEM" })], [], { from: "2026-11-01", to: "2026-11-30" });
    expect(sheet.columns.map((c) => c.date)).toEqual(["2026-11-04", "2026-11-05"]);
  });
});

describe("attendance totals of a term or the year", () => {
  const year = { from: "2026-09-07", to: "2027-05-31" };

  it("splits the school year at 16/01", () => {
    expect(rangeOfYear("hk1", year)).toEqual({ from: "2026-09-07", to: "2027-01-15" });
    expect(rangeOfYear("hk2", year)).toEqual({ from: "2027-01-16", to: "2027-05-31" });
    expect(rangeOfYear("year", year)).toEqual(year);
  });

  it("counts K, P, sessions held and the attendance rate per student", () => {
    const absent = (studentId: string, excused: boolean) => ({ excused, shortName: studentId, studentId });
    const sheet = buildAttendanceSheet(
      [
        p("2026-09-10", 1, { absentees: [absent("a", false)] }),
        p("2026-12-03", 1, { absentees: [absent("a", true), absent("b", false)] }),
        p("2027-02-01", 1, { absentees: [absent("a", false)] }),
        p("2027-05-20", 1, { happened: false }),
      ],
      [{ id: "a", name: "An" }, { id: "b", name: "Bình" }],
      { ...year, subjectId: "s1" },
    );
    const totals = attendanceTotals(sheet);
    expect(totals.sessions).toBe(3);
    expect(totals.rows[0]).toMatchObject({ absentExcused: 1, absentUnexcused: 2, present: 0, rate: 0 });
    expect(totals.rows[1]).toMatchObject({ absentExcused: 0, absentUnexcused: 1, present: 2, rate: 66.7 });
    expect(attendanceTotals(buildAttendanceSheet([], [{ id: "a", name: "An" }], year)).rows[0]?.rate).toBeNull();
    expect(totalsRows(totals)[2]).toEqual([2, "Bình", 3, 2, 1, 0, 66.7]);
    expect(sheetRows(sheet)[0]).toEqual(["STT", "Họ và tên", "10/09 T1", "03/12 T1", "01/02 T1", "20/05 T1", "Vắng K", "Vắng P"]);
    expect(sheetRows(sheet)[1]).toEqual([1, "An", "K", "P", "K", "", 2, 1]);
  });
});
