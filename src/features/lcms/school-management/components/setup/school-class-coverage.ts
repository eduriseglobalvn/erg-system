import type { SchoolClassTeachers } from "@/features/lcms/school-management/api/school-management-api";
import type { SchoolClass } from "@/features/lcms/school-management/types/school-management-types";

type Assignment = SchoolClassTeachers["assignments"][number];
export type SchoolTeacher = { classes: SchoolClass[]; id: string; name: string; students: number };

/** Who is in charge of which classes of one school, and the classes nobody is in charge of. */
export function classCoverage(classes: ReadonlyArray<SchoolClass>, assignments: ReadonlyArray<Assignment>) {
  const teachers = new Map<string, SchoolTeacher>();
  const covered = new Set<string>();
  const sorted = [...classes].sort((a, b) => a.name.localeCompare(b.name, "vi", { numeric: true }));
  sorted.forEach((classroom) => assignments.filter((item) => item.classId === classroom.id).forEach((item) => {
    covered.add(classroom.id);
    const teacher = teachers.get(item.teacherUserId) ?? { classes: [], id: item.teacherUserId, name: item.teacherName, students: 0 };
    teachers.set(item.teacherUserId, { ...teacher, classes: [...teacher.classes, classroom], students: teacher.students + classroom.studentCount });
  }));
  return {
    teachers: [...teachers.values()].sort((a, b) => a.name.localeCompare(b.name, "vi")),
    withoutTeacher: sorted.filter((classroom) => !covered.has(classroom.id)),
  };
}

/** "7/2, 9/1 và 3 lớp nữa" */
export function shortClassList(classes: ReadonlyArray<SchoolClass>, max = 4) {
  const names = classes.slice(0, max).map((item) => item.name).join(", ");
  return classes.length > max ? `${names} và ${classes.length - max} lớp nữa` : names;
}
