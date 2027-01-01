export type SchoolAcademicYearRecord = {
  id: string;
  startYear: number;
  endYear: number;
  displayName: string;
  status: string;
  startsOn?: string | null;
  endsOn?: string | null;
  version: number;
};

export type SchoolGradeRecord = {
  id: string;
  academicYearId: string;
  gradeCode: string;
  label: string;
  sortOrder: number;
  status: string;
  source: string;
};

export type SchoolPermissions = {
  canCreateSchool: boolean;
  canUpdateSchool: boolean;
  canArchiveSchool: boolean;
  canManageClasses: boolean;
};

export type SchoolClassInput = {
  name: string;
  grade?: string | null;
  academicYear?: string | null;
  homeroomTeacherId?: string | null;
  status?: string | null;
};

export type SchoolStudentInput = {
  studentCode: string;
  fullName: string;
  academicClassId?: string | null;
  email?: string | null;
  username?: string | null;
  gender?: string | null;
  birthday?: string | null;
  phone?: string | null;
  address?: string | null;
  parentName?: string | null;
  parentPhone?: string | null;
  parentEmail?: string | null;
  parentRelationship?: string | null;
  enrollmentDate?: string | null;
  note?: string | null;
  status?: string | null;
};

/** Import row that also asks for a login account. Sent over REST only: GraphQL variables must not carry passwords. */
export type SchoolStudentAccountInput = SchoolStudentInput & { password: string };

export type SchoolEnrollmentItem = {
  studentId: string;
  classId: string;
  academicYear?: string | null;
};

export type OperationalClassRecord = {
  id: string;
  tenantId: string;
  schoolId: string;
  name: string;
  grade?: string | null;
  academicYear?: string | null;
  homeroomTeacherId?: string | null;
  status: string;
  version: number;
  updatedAt?: string | null;
};

export type OperationalStudentRecord = {
  id: string;
  tenantId: string;
  schoolId: string;
  academicClassId?: string | null;
  studentCode: string;
  fullName: string;
  username?: string | null;
  authUserId?: string | null;
  email?: string | null;
  gender?: string | null;
  birthday?: string | null;
  phone?: string | null;
  address?: string | null;
  parentName?: string | null;
  parentPhone?: string | null;
  parentEmail?: string | null;
  parentRelationship?: string | null;
  enrollmentDate?: string | null;
  note?: string | null;
  status: string;
  version: number;
  updatedAt?: string | null;
};

export type OperationalEnrollmentRecord = {
  id: string;
  tenantId: string;
  schoolId: string;
  studentId: string;
  classId: string;
  academicYear?: string | null;
  status: string;
  version: number;
  replayed: boolean;
  updatedAt?: string | null;
};

export type BulkStudentImportResult = {
  idempotencyKey?: string | null;
  requested: number;
  created: number;
  replayed: number;
  items: OperationalStudentRecord[];
  /** Only on the REST (account) import: rows already on the roster, returned untouched. */
  replayedStudentIds?: string[];
};

export type BulkEnrollmentResult = {
  idempotencyKey?: string | null;
  requested: number;
  enrolled: number;
  replayed: number;
  items: OperationalEnrollmentRecord[];
};

export type DirectoryItem = {
  id: string;
  name: string;
  schoolType: string;
  status: string;
  district?: string | null;
  academicYear?: string | null;
  hasLocation?: boolean;
  classCount: number;
  /** Classes of the current year with a published teaching schedule. */
  scheduledClassCount?: number | null;
  studentCount: number;
  version: number;
};

export type DirectoryWorkspace = {
  items: DirectoryItem[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
};

/** `revision` is sent back on save, so the server can refuse to write over a point that was moved meanwhile. */
export type SchoolLocation = { siteId?: string; lat: number; lng: number; radiusM: number; revision?: string };

export type OperationsWorkspace = {
  school: {
    id: string;
    name: string;
    schoolType: string;
    status: string;
    address?: string | null;
    district?: string | null;
    principalName?: string | null;
    contactPhone?: string | null;
    contactEmail?: string | null;
    currentAcademicYearId?: string | null;
    version: number;
    location?: SchoolLocation | null;
  };
  summary: {
    classCount: number;
    activeClassCount: number;
    studentCount: number;
    gradeCount: number;
    students: SchoolStudentStats;
    scoredStudentCount: number;
    averageScore?: number | null;
  };
  academicYears: Array<Omit<SchoolAcademicYearRecord, "version"> & { version: string | number }>;
  grades: SchoolGradeRecord[];
  classes: Array<{ id: string; name: string; grade?: string | null; homeroomTeacher?: string | null; studentCount: number; status?: string | null; version?: string | null }>;
  subjects: Array<{ id: string; name: string; code?: string | null; studentCount: number; teacherCount: number }>;
  permissions: SchoolPermissions;
};

/** Counts over a school's students, computed in SQL (the list itself is paged). */
/** What the admin home and the audience picker need of a school; the whole scope comes in one request. */
export type SchoolOverview = {
  id: string;
  studentCount: number;
  assignedStudentCount: number;
  /** Grade codes ("7") of the current school year. */
  grades: string[];
  classes: Array<{ id: string; name: string; grade: string; homeroomTeacher: string }>;
};

export type SchoolStudentStats = { total: number; atRisk: number; studying: number; profileComplete: number; assigned: number };

export type SchoolStudentRow = { id: string; code?: string | null; fullName: string; birthDate?: string | null; grade?: string | null; className?: string | null; guardianPhone?: string | null; subjectIds: string[]; status: string; averageScore?: number | null; username?: string | null; classId?: string | null; version?: string | null; withdrawalRequestedAt?: string | null; withdrawalReason?: string | null; withdrawalRequestedByName?: string | null };

export type SchoolStudentFilters = { search?: string; grade?: string; className?: string; status?: "studying" | "at-risk" | "inactive" | "pending" | "unplaced" | "withdrawal" | "left" };

export type SchoolStudentPageResponse = Omit<DirectoryWorkspace, "items"> & { items: SchoolStudentRow[]; stats: SchoolStudentStats };

export type SchoolCommandResponse = OperationsWorkspace["school"] & {
  currentAcademicYear?: SchoolAcademicYearRecord | null;
  grades?: SchoolGradeRecord[];
};
