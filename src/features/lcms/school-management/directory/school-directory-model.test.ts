import { describe, expect, it } from "vitest";

import { sumWeeks } from "@/features/lcms/school-management/monitoring/monitor-model";
import type { MonitorUnit } from "@/features/lcms/school-management/monitoring/training-monitor-api";
import type { PartnerSchool } from "@/features/lcms/school-management/types/school-management-types";

import { directoryRows, matchesMark, orderRows, searchRows } from "./school-directory-model";

const school = (id: string, name: string, extra: Partial<PartnerSchool> = {}) =>
  ({ classCount: 4, classes: [], code: id, district: "Quận 1", id, name, schoolType: "secondary", status: "active", studentCount: 100, ...extra }) as unknown as PartnerSchool;
const unit = (id: string, score: number, classesWithTeacher = 4) =>
  ({ classCount: 4, classesWithTeacher, id, weeks: [{ ...sumWeeks([]), assigned: 10, done: 10, scoreSum: score * 10, scored: 10 }] }) as unknown as MonitorUnit;

const rows = directoryRows(
  [school("a", "THCS Lê Lợi"), school("b", "Tiểu học Kim Đồng", { district: "Quận 3" }), school("c", "THPT Trần Phú"), school("d", "THCS Colette", { status: "paused" })],
  [unit("a", 90), unit("b", 40, 3), unit("d", 90)],
);

describe("school directory rows", () => {
  it("puts the weakest school first and unrated schools last", () => {
    const working = searchRows(rows, { district: "", search: "", state: "working" });
    expect(orderRows(working, "first").map((row) => row.school.id)).toEqual(["b", "a", "c"]);
    expect(orderRows(working, "best").map((row) => row.school.id)).toEqual(["a", "b", "c"]);
  });

  it("does not rate a paused school", () => {
    expect(rows[3]).toMatchObject({ level: "none", quality: null, todo: "" });
  });

  it("names the missing teachers first, then the missing timetable", () => {
    expect(rows[1].todo).toBe("1 lớp chưa có giáo viên");
    expect(directoryRows([school("a", "A", { scheduledClassCount: 1 })], undefined)[0].todo).toBe("3 lớp chưa có lịch dạy");
  });

  it("filters by accent-free search, district and rating", () => {
    expect(searchRows(rows, { district: "", search: "kim dong", state: "working" })).toHaveLength(1);
    expect(searchRows(rows, { district: "Quận 1", search: "", state: "working" })).toHaveLength(2);
    expect(rows.filter((row) => matchesMark(row, "good")).map((row) => row.school.id)).toEqual(["a"]);
    expect(rows.filter((row) => matchesMark(row, "missing")).map((row) => row.school.id)).toEqual(["b"]);
  });
});
