import type { SchoolClassTeachers } from "@/features/lcms/school-management/api/school-management-api";
import { classCoverage } from "@/features/lcms/school-management/components/setup/school-class-coverage";
import { meanScore, percent } from "@/features/lcms/school-management/monitoring/monitor-model";
import type { TrainingMonitor } from "@/features/lcms/school-management/monitoring/training-monitor-api";
import { isWorkingSchool, type PartnerSchool } from "@/features/lcms/school-management/types/school-management-types";

export type TeacherSchool = SchoolClassTeachers["teacherSchools"][number];
export type TeacherOrder = "name" | "remind" | "score";
export type TeacherRow = {
  classes: number;
  /** Share of the students of their classes who did work in the last full week. */
  did: number | null;
  id: string;
  /** Lesson reports owed over the last 30 days; null until the figures are in. */
  missing: number | null;
  name: string;
  schools: TeacherSchool[];
  score: number | null;
  students: number | null;
};

/** One row per teacher in charge of classes, with their schools and the figures of the last full week. */
export function teacherRows(data: Pick<SchoolClassTeachers, "candidates" | "teacherSchools"> | undefined, monitor: TrainingMonitor | undefined, schoolId: string | null): TeacherRow[] {
  const names = new Map(data?.candidates.map((candidate) => [candidate.id, candidate.fullName]));
  const figures = new Map(monitor?.teachers.map((teacher) => [teacher.id, teacher]));
  const bySchool = new Map<string, TeacherSchool[]>();
  for (const item of data?.teacherSchools ?? []) {
    if (schoolId && item.schoolId !== schoolId) continue;
    bySchool.set(item.teacherUserId, [...(bySchool.get(item.teacherUserId) ?? []), item]);
  }
  return [...bySchool].map(([id, schools]) => {
    const own = figures.get(id);
    return {
      classes: schools.reduce((sum, item) => sum + item.classNames.length, 0),
      did: own ? percent(own.done, own.assigned) : null,
      id,
      missing: own?.missingReports ?? null,
      name: names.get(id) ?? "Giáo viên không còn hoạt động",
      schools: [...schools].sort((a, b) => a.schoolName.localeCompare(b.schoolName, "vi", { numeric: true })),
      score: own ? meanScore(own.scoreSum, own.scored) : null,
      students: own?.studentCount ?? null,
    };
  });
}

export type TeacherGap = { classes: number; id: string; name: string; note: string; schoolId: string };

/** Classes nobody is in charge of: named when `school` is given, else counted per school, most first. */
export function teacherGaps(data: SchoolClassTeachers, schools: ReadonlyArray<PartnerSchool>, school: PartnerSchool | null): TeacherGap[] {
  if (school) {
    return classCoverage(school.classes, data.assignments).withoutTeacher.map((item) => ({ classes: 1, id: item.id, name: `Lớp ${item.name}`, note: `${item.studentCount} học sinh`, schoolId: school.id }));
  }
  return schools.filter(isWorkingSchool).flatMap((item) => {
    const covered = new Set(data.teacherSchools.filter(({ schoolId }) => schoolId === item.id).flatMap(({ classNames }) => classNames));
    const missing = (item.classCount ?? 0) - covered.size;
    return missing > 0 ? [{ classes: missing, id: item.id, name: item.name, note: `${missing} lớp`, schoolId: item.id }] : [];
  }).sort((a, b) => b.classes - a.classes || a.name.localeCompare(b.name, "vi"));
}

export function orderTeachers(rows: ReadonlyArray<TeacherRow>, order: TeacherOrder): TeacherRow[] {
  const by = {
    name: () => 0,
    remind: (a: TeacherRow, b: TeacherRow) => (b.missing ?? 0) - (a.missing ?? 0),
    score: (a: TeacherRow, b: TeacherRow) => (b.score ?? -1) - (a.score ?? -1),
  }[order];
  return [...rows].sort((a, b) => by(a, b) || a.name.localeCompare(b.name, "vi"));
}
