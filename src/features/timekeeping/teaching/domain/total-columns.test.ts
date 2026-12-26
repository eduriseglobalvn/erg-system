import { describe, expect, it } from "vitest";

import type { TeachingPeriodRow } from "../../api/timekeeping-teaching-api";
import { allPages, distinctValues, filterByColumns, scopePeriods, sortPeriods, TOTAL_COLUMNS, classList } from "./total-columns";

const row = (patch: Partial<TeachingPeriodRow> = {}): TeachingPeriodRow => ({
  date: "2026-09-08", weekday: 2, periodNo: 8, sessionPeriod: 3, schoolName: "THCS A", from: "09:30:00", to: "10:15:00",
  className: "8A4", level: "Toán Cơ Bản", schoolLevel: 2, subjectName: "IC3 GS6", lessonContent: "Bài 1", teacherName: "Cô An", ...patch,
});
const values = (r: TeachingPeriodRow) => TOTAL_COLUMNS.map((c) => c.value(r));

describe("TOTAL_COLUMNS", () => {
  it("has the 13 columns of the sample, in order", () => {
    expect(TOTAL_COLUMNS.map((c) => c.label)).toEqual(["Năm", "Tháng", "Ngày", "Thứ", "Tiết", "Trường", "Từ", "Đến", "Lớp", "Cấp", "Môn", "Nội dung giảng dạy", "Giáo viên"]);
  });

  it("writes each value as the sample does", () => {
    expect(values(row())).toEqual([2026, 9, 8, 3, 3, "THCS A", "9h30", "10h15", "8A4", 2, "IC3 GS6", "Bài 1", "Cô An"]);
  });

  it("writes CN for Sunday and leaves a missing school level blank instead of guessing", () => {
    const [, , , weekday, , , , , , level] = values(row({ weekday: 7, schoolLevel: undefined }));
    expect([weekday, level]).toEqual(["CN", ""]);
  });

  it("writes the period of the morning or afternoon, not of the whole day", () => {
    expect(values(row({ periodNo: 7, sessionPeriod: 2 }))[4]).toBe(2);
    expect(values(row({ periodNo: 7, sessionPeriod: undefined }))[4]).toBe("");
  });
});

describe("column filters", () => {
  const rows = [row(), row({ className: "8A5", from: "15:15:00" }), row({ className: "6A1", teacherName: "Thầy Bình", from: "13:15:00" })];

  it("lists each value once, numbers and times in natural order", () => {
    expect(distinctValues(rows, "from")).toEqual(["9h30", "13h15", "15h15"]);
    expect(distinctValues(rows, "teacher")).toEqual(["Cô An", "Thầy Bình"]);
  });

  it("drops the unticked values of several columns at once", () => {
    const kept = filterByColumns(rows, { from: new Set(["15h15"]), teacher: new Set(["Thầy Bình"]) });
    expect(kept.map((r) => r.className)).toEqual(["8A4"]);
  });
});

describe("scopePeriods (the toolbar, on export rows)", () => {
  const rows = [row({ teacherId: "a" }), row({ teacherId: "b", date: "2026-10-01", lessonContent: "Ôn tập" })];
  const scope = { from: "2026-01-01", to: "2026-12-31" };

  it("narrows by date range and teacher id, never by name", () => {
    expect(scopePeriods(rows, { from: "2026-10-01", to: "2026-10-31" })).toEqual([rows[1]]);
    expect(scopePeriods(rows, { ...scope, teacherId: "a" })).toEqual([rows[0]]);
    expect(scopePeriods([row()], { ...scope, teacherId: "a" })).toEqual([]);
  });

  it("searches class, subject, school, teacher and content, ignoring case", () => {
    expect(scopePeriods(rows, { ...scope, q: "ôn TẬP" })).toEqual([rows[1]]);
  });
});

it("groups by school, then teacher, then day and time; same-name teachers stay apart", () => {
  const at = (schoolName: string, teacherId: string, date: string, from: string) => ({ schoolName, teacherId, teacherName: "An", date, from });
  const input = [at("B", "t1", "2026-09-01", "07:00"), at("A", "t2", "2026-09-01", "07:00"), at("A", "t1", "2026-09-02", "07:00"), at("A", "t1", "2026-09-01", "13:00"), at("A", "t1", "2026-09-01", "07:00")];
  const copy = [...input];
  expect(sortPeriods(input).map((r) => [r.schoolName, r.teacherId, r.date?.slice(-2), r.from])).toEqual([
    ["A", "t1", "01", "07:00"], ["A", "t1", "01", "13:00"], ["A", "t1", "02", "07:00"], ["A", "t2", "01", "07:00"], ["B", "t1", "01", "07:00"],
  ]);
  expect(input).toEqual(copy);
});

it("collects every page of a paged list", async () => {
  const pages = [{ rows: [row()], total: 2, size: 1 }, { rows: [row({ className: "8A5" })], total: 2, size: 1 }];
  expect((await allPages(async (page) => pages[page])).map((r) => r.className)).toEqual(["8A4", "8A5"]);
});

describe("classList", () => {
  it("orders the classes by number, as the sample («10A4» before «10A10»)", () => {
    expect(classList("10A10, 10A12, 10A4, 10A6")).toBe("10A4; 10A6; 10A10; 10A12");
    expect(classList(undefined)).toBe("");
  });
});
