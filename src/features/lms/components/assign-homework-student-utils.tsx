
import type { LmsStudentGroup } from "@/features/lms/api/lms-assignment-command-api";
import { classroomStudents } from "@/features/lms/classroom/api/classroom-defaults";
import type { ClassroomStudent } from "@/domain/school/classroom-types";
import { matchesStudentName, sortByStudentName } from "@/domain/school/student-name-order";

export function getClassStudents(classId?: string) {
  return classroomStudents.filter((student) => !classId || student.classId === classId);
}

/** Students matching the search (accents ignored), in class-register order A→Z by given name (BUG-027). */
export function filterAssignStudents(students: ClassroomStudent[], query: string): ClassroomStudent[] {
  return sortByStudentName(students.filter((student) => matchesStudentName(student.name, query)), (student) => student.name);
}

export function resolveAssignHomeworkClassStudents(
  workspaceStudents: ClassroomStudent[] | undefined,
  fallbackStudents: ClassroomStudent[],
  apiBacked: boolean,
) {
  if (apiBacked) return workspaceStudents ?? [];
  return workspaceStudents?.length ? workspaceStudents : fallbackStudents;
}

export type AssignHomeworkGroupOption = {
  id: string;
  name: string;
  color: string;
  source: string;
  studentIds: string[];
  /** Members come from more than one class (known only once their class rosters are loaded). */
  crossClass?: boolean;
};

export function mapLmsStudentGroupsToAssignHomeworkGroups(groups: LmsStudentGroup[]): AssignHomeworkGroupOption[] {
  return groups.map((group) => ({
    id: group.id,
    name: group.name,
    color: group.color || "var(--erg-blue)",
    source: group.note || "Nhóm học sinh",
    studentIds: group.studentIds,
  }));
}

export function markCrossClassGroups(groups: AssignHomeworkGroupOption[], students: ClassroomStudent[]): AssignHomeworkGroupOption[] {
  const classIdByStudentId = new Map(students.map((student) => [student.id, student.classId]));
  return groups.map((group) => {
    const classIds = new Set(group.studentIds.map((id) => classIdByStudentId.get(id)).filter(Boolean));
    return { ...group, crossClass: classIds.size > 1 };
  });
}

export function resolveAssignHomeworkGroups(
  apiGroups: AssignHomeworkGroupOption[] | undefined,
  fallbackGroups: AssignHomeworkGroupOption[],
  apiBacked: boolean,
): AssignHomeworkGroupOption[] {
  if (apiBacked) return apiGroups ?? [];
  return apiGroups?.length ? apiGroups : fallbackGroups;
}

export function resolveAssignHomeworkGradeStudentIds(
  selectedClassIds: Set<string>,
  selectedStudentIdsByClass: Record<string, string[]>,
  availableStudentIdsByClass: Record<string, string[]>,
) {
  return Array.from(
    new Set(
      Array.from(selectedClassIds)
        .flatMap((classId) => selectedStudentIdsByClass[classId] ?? availableStudentIdsByClass[classId] ?? [])
        .filter(Boolean),
    ),
  );
}
