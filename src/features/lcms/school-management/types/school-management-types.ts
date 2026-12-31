export type SchoolStatus = "active" | "onboarding" | "paused" | "archived";

/** Schools that take new work: pickers and work lists skip paused and archived ones. */
export function isWorkingSchool(school: { status: SchoolStatus }) {
  return school.status === "active" || school.status === "onboarding";
}

export type SchoolType = "primary" | "secondary" | "high-school" | "university" | "training-center";

export type SchoolStudent = {
  id: string;
  code: string;
  fullName: string;
  birthDate: string;
  grade: string;
  className: string;
  guardianPhone: string;
  subjectIds: string[];
  /** "inactive" is «Tạm ngưng» (away for a while), "left" is «Đã nghỉ học» (taken off the roll). */
  status: "studying" | "at-risk" | "inactive" | "left" | "pending";
  averageScore?: number | null;
  /** A teacher reported that the student left. On a student who is still studying it waits for the office; on one who left it is why. */
  withdrawal?: { requestedAt: string; reason: string; requestedBy: string } | null;
  version?: number;
  academicClassId?: string | null;
  /** Login to create together with the student (import only; never read back from the API). */
  account?: { username: string; password: string } | null;
};

export type SchoolClass = {
  id: string;
  name: string;
  grade: string;
  /** Display names of the teachers in charge of the class, comma-separated; "" when none. */
  homeroomTeacher: string;
  studentCount: number;
  status?: string;
  academicYear?: string | null;
  homeroomTeacherId?: string | null;
  version?: number;
};

export type SchoolSubject = {
  id: string;
  name: string;
  code: string;
  studentCount: number;
  teacherCount: number;
  status?: string;
  version?: number;
};

export type SchoolReview = {
  id: string;
  author: string;
  role: string;
  rating: number;
  content: string;
  createdAt: string;
};

/** The school's main punch site; its address is the school's own `address`. */
import type { SchoolLocation } from "@/features/lcms/school-management/api/school-api/types";
export type { SchoolLocation };

export type PartnerSchool = {
  location?: SchoolLocation | null;
  /** From the directory, which does not carry the location itself. */
  hasLocation?: boolean;
  id: string;
  code: string;
  name: string;
  address: string;
  district: string;
  principal: string;
  contactPhone: string;
  contactEmail: string;
  academicYear: string;
  schoolType: SchoolType;
  status: SchoolStatus;
  joinedAt: string;
  classes: SchoolClass[];
  grades: string[];
  subjects: SchoolSubject[];
  reviews: SchoolReview[];
  version?: number;
  studentCount?: number;
  classCount?: number;
  /** School list only: classes of the current year that have a published teaching schedule. */
  scheduledClassCount?: number;
  /** Only on the school detail (operations) read; the student list itself is paged via getSchoolStudents. */
  studentStats?: import("@/features/lcms/school-management/api/school-management-api").SchoolStudentStats;
  scoredStudentCount?: number;
  averageScore?: number | null;
  academicYears?: import("@/features/lcms/school-management/api/school-management-api").SchoolAcademicYearRecord[];
  gradeRecords?: import("@/features/lcms/school-management/api/school-management-api").SchoolGradeRecord[];
  permissions?: import("@/features/lcms/school-management/api/school-management-api").SchoolPermissions;
};

export type SchoolDraft = Pick<
  PartnerSchool,
  "name" | "address" | "district" | "principal" | "contactPhone" | "contactEmail" | "academicYear" | "schoolType" | "status"
> & { lat: string; lng: string; radiusM: string };

export type StudentImportRow = Omit<SchoolStudent, "id" | "subjectIds" | "status"> & {
  id: string;
  note: string;
  valid: boolean;
};
