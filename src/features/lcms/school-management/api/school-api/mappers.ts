import type {
  PartnerSchool,
  SchoolStatus,
  SchoolType,
} from "@/features/lcms/school-management/types/school-management-types";
import type { DirectoryItem, OperationsWorkspace, SchoolCommandResponse, SchoolStudentRow } from "@/features/lcms/school-management/api/school-api/types";
import type { SchoolStudent } from "@/features/lcms/school-management/types/school-management-types";

export function mapDirectorySchool(item: DirectoryItem): PartnerSchool {
  return {
    id: item.id,
    code: item.id,
    name: item.name,
    address: "",
    hasLocation: item.hasLocation,
    district: item.district ?? "",
    principal: "",
    contactPhone: "",
    contactEmail: "",
    academicYear: item.academicYear ?? "",
    schoolType: fromApiSchoolType(item.schoolType),
    status: fromApiStatus(item.status),
    joinedAt: "",
    classes: [],
    grades: [],
    subjects: [],
    reviews: [],
    version: Number(item.version),
    studentCount: Number(item.studentCount),
    classCount: Number(item.classCount),
    // Missing only in cached/mocked data: a backend without the field rejects the whole query, so both ship together.
    scheduledClassCount: item.scheduledClassCount == null ? undefined : Number(item.scheduledClassCount),
  };
}

/** ENROLLED is what the roster import and «Ghi danh vào lớp» store: that student is studying (BUG-A-060). */
export function studentDisplayStatus(status: string): "studying" | "at-risk" | "inactive" | "left" | "pending" {
  const value = status.toUpperCase();
  if (value === "PENDING_APPROVAL") return "pending"; // added by a teacher, waits for the academic office
  if (value === "ARCHIVED") return "left";
  return value === "AT_RISK" ? "at-risk" : value === "ACTIVE" || value === "ENROLLED" ? "studying" : "inactive";
}

export const gradeCode = (code: string) => code.replace(/^GRADE[-_]?/i, "");

export function mapOperations(workspace: OperationsWorkspace): PartnerSchool {
  const currentYear = workspace.academicYears.find((year) => year.id === workspace.school.currentAcademicYearId)
    ?? workspace.academicYears.find((year) => year.status.toUpperCase() === "CURRENT")
    ?? workspace.academicYears[0];
  return {
    id: workspace.school.id,
    code: workspace.school.id,
    name: workspace.school.name,
    address: workspace.school.address ?? "",
    location: workspace.school.location ?? null,
    hasLocation: Boolean(workspace.school.location),
    district: workspace.school.district ?? "",
    principal: workspace.school.principalName ?? "",
    contactPhone: workspace.school.contactPhone ?? "",
    contactEmail: workspace.school.contactEmail ?? "",
    academicYear: currentYear?.displayName ?? "",
    schoolType: fromApiSchoolType(workspace.school.schoolType),
    status: fromApiStatus(workspace.school.status),
    joinedAt: "",
    // An archived class keeps its students on record but leaves the school's working list.
    classes: workspace.classes.filter((classroom) => classroom.status?.toUpperCase() !== "ARCHIVED").map((classroom) => ({
      id: classroom.id,
      name: classroom.name,
      grade: classroom.grade ?? "",
      // Names of the teachers in charge ("Giáo viên phụ trách"), empty when the class has none; each screen words its own fallback.
      homeroomTeacher: classroom.homeroomTeacher ?? "",
      studentCount: classroom.studentCount,
      status: classroom.status ?? "",
      version: classroom.version != null ? Number(classroom.version) : undefined,
    })).sort((a, b) => a.name.localeCompare(b.name, "vi", { numeric: true })),
    grades: workspace.grades.map((grade) => gradeCode(grade.gradeCode)),
    subjects: workspace.subjects.map((subject) => ({
      id: subject.id,
      name: subject.name,
      code: subject.code ?? "",
      studentCount: subject.studentCount,
      teacherCount: subject.teacherCount,
      status: "ACTIVE",
      version: undefined,
    })),
    reviews: [],
    version: Number(workspace.school.version),
    studentCount: Number(workspace.summary.studentCount),
    classCount: Number(workspace.summary.classCount),
    studentStats: workspace.summary.students,
    scoredStudentCount: workspace.summary.scoredStudentCount,
    averageScore: workspace.summary.averageScore ?? null,
    academicYears: workspace.academicYears.map((year) => ({ ...year, version: Number(year.version) })),
    gradeRecords: workspace.grades,
    permissions: workspace.permissions,
  };
}

export function mapSchoolStudent(student: SchoolStudentRow): SchoolStudent {
  return {
    id: student.id,
    code: student.code ?? "",
    fullName: student.fullName,
    birthDate: student.birthDate ?? "",
    grade: student.grade ?? "",
    className: student.className ?? "",
    guardianPhone: student.guardianPhone ?? "",
    subjectIds: student.subjectIds,
    status: studentDisplayStatus(student.status),
    averageScore: student.averageScore ?? null,
    withdrawal: student.withdrawalRequestedAt
      ? { requestedAt: student.withdrawalRequestedAt, reason: student.withdrawalReason ?? "", requestedBy: student.withdrawalRequestedByName ?? "" }
      : null,
    academicClassId: student.classId ?? null,
    version: Number(student.version ?? 0),
  };
}

export function mapCommandSchool(response: SchoolCommandResponse) {
  const currentYear = response.currentAcademicYear;
  return {
    id: response.id,
    version: Number(response.version),
    academicYear: currentYear?.displayName ?? "",
  };
}

export function toApiSchoolType(value: SchoolType) {
  return ({ primary: "PRIMARY", secondary: "SECONDARY", "high-school": "HIGH_SCHOOL", university: "UNIVERSITY", "training-center": "TRAINING_CENTER" } as const)[value];
}

export function fromApiSchoolType(value: string): SchoolType {
  return ({ PRIMARY: "primary", SECONDARY: "secondary", HIGH_SCHOOL: "high-school", UNIVERSITY: "university", TRAINING_CENTER: "training-center" } as const)[value.toUpperCase() as "PRIMARY"] ?? "training-center";
}

export function toApiStatus(value: SchoolStatus) {
  return ({ active: "ACTIVE", onboarding: "ONBOARDING", paused: "PAUSED", archived: "ARCHIVED" } as const)[value];
}

export function fromApiStatus(value: string): SchoolStatus {
  return ({ ACTIVE: "active", ONBOARDING: "onboarding", PAUSED: "paused", ARCHIVED: "archived" } as const)[value.toUpperCase() as "ACTIVE"] ?? "paused";
}

export function academicYearStart(value: string) {
  const year = Number(value.match(/\d{4}/)?.[0]);
  return Number.isFinite(year) && year >= 2000 ? year : new Date().getFullYear();
}
