import { expect, it } from "vitest";

import type { SchoolClassTeachers } from "@/features/lcms/school-management/api/school-management-api";
import type { TrainingMonitor } from "@/features/lcms/school-management/monitoring/training-monitor-api";
import type { PartnerSchool } from "@/features/lcms/school-management/types/school-management-types";

import { orderTeachers, teacherGaps, teacherRows } from "./class-teachers-model";

const data = {
  assignments: [{ classId: "c1", teacherName: "An", teacherUserId: "an" }],
  candidates: [{ fullName: "An", id: "an" }, { fullName: "Bình", id: "binh" }],
  teacherSchools: [
    { classNames: ["6/1"], schoolId: "s1", schoolName: "A", teacherUserId: "an" },
    { classNames: ["7/1", "7/2"], schoolId: "s2", schoolName: "B", teacherUserId: "an" },
    { classNames: ["7/1"], schoolId: "s2", schoolName: "B", teacherUserId: "binh" },
  ],
} as SchoolClassTeachers;
const monitor = { teachers: [{ assigned: 40, classCount: 1, done: 30, id: "binh", missingReports: 2, name: "Bình", scored: 10, scoreSum: 700, studentCount: 40 }] } as unknown as TrainingMonitor;

it("joins assignments and figures into one row per teacher", () => {
  const rows = teacherRows(data, monitor, null);
  expect(rows).toHaveLength(2);
  expect(rows[0]).toMatchObject({ classes: 3, did: null, missing: null, name: "An", score: null });
  expect(rows[1]).toMatchObject({ classes: 1, did: 75, missing: 2, students: 40 });
  expect(orderTeachers(rows, "remind").map((row) => row.id)).toEqual(["binh", "an"]);
  expect(orderTeachers(rows, "name").map((row) => row.id)).toEqual(["an", "binh"]);
  expect(teacherRows(data, monitor, "s1").map((row) => row.id)).toEqual(["an"]);
});

it("counts the classes nobody is in charge of per school, and names them inside one school", () => {
  const schools = [{ classCount: 4, id: "s1", name: "A", status: "active" }, { classCount: 2, id: "s2", name: "B", status: "active" }, { classCount: 9, id: "s3", name: "C", status: "archived" }] as PartnerSchool[];
  // Two teachers sharing 7/1 cover it once.
  expect(teacherGaps(data, schools, null)).toEqual([{ classes: 3, id: "s1", name: "A", note: "3 lớp", schoolId: "s1" }]);
  const school = { classes: [{ id: "c1", name: "6/1", studentCount: 20 }, { id: "c2", name: "6/2", studentCount: 25 }], id: "s1" } as PartnerSchool;
  expect(teacherGaps(data, schools, school).map(({ name, note }) => `${name} ${note}`)).toEqual(["Lớp 6/2 25 học sinh"]);
});
