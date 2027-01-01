import { graphQlRequest } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";
import { gradeCode, mapDirectorySchool, mapOperations, mapSchoolStudent } from "@/features/lcms/school-management/api/school-api/mappers";
import type { DirectoryWorkspace, OperationsWorkspace, SchoolOverview, SchoolStudentFilters, SchoolStudentPageResponse, SchoolStudentRow } from "@/features/lcms/school-management/api/school-api/types";
import type { CredentialRow } from "@/features/lcms/school-management/utils/student-account-credentials";

const STUDENT_ACCOUNTS_PAGE_SIZE = 200; // the server's maximum page size

const DIRECTORY_QUERY = `
  query LcmsSchoolDirectory($input: SchoolDirectoryInput) {
    lcms {
      schoolDirectory(input: $input) {
        items { id name slug schoolType status district academicYear classCount scheduledClassCount studentCount version hasLocation }
        page size totalItems totalPages hasNext hasPrevious
      }
    }
  }
`;

const OPERATIONS_QUERY = `
  query LcmsSchoolOperations($input: SchoolOperationsInput!) {
    lcms {
      schoolOperations(input: $input) {
        school { id name slug schoolType status address district principalName contactPhone contactEmail currentAcademicYearId version location { siteId lat lng radiusM revision } }
        summary {
          classCount activeClassCount studentCount gradeCount scoredStudentCount averageScore
          students { total atRisk studying profileComplete assigned }
        }
        academicYears { id startYear endYear displayName status startsOn endsOn version }
        grades { id academicYearId gradeCode label sortOrder status source }
        classes { id name grade homeroomTeacher studentCount status version }
        subjects { id name code studentCount teacherCount }
        permissions { canCreateSchool canUpdateSchool canArchiveSchool canManageClasses }
      }
    }
  }
`;

const STUDENTS_QUERY = `
  query LcmsSchoolStudents($input: SchoolStudentsInput!) {
    lcms {
      schoolStudents(input: $input) {
        items { id code fullName birthDate grade className guardianPhone subjectIds status averageScore classId version withdrawalRequestedAt withdrawalReason withdrawalRequestedByName }
        page size totalItems totalPages hasNext hasPrevious
        stats { total atRisk studying profileComplete assigned }
      }
    }
  }
`;

export async function getSchoolDirectory(search = "", signal?: AbortSignal) {
  const data = await graphQlRequest<{ lcms: { schoolDirectory: DirectoryWorkspace } }, { input: { search?: string; page: number; size: number } }>({
    operationName: "LcmsSchoolDirectory",
    portal: "lcms",
    query: DIRECTORY_QUERY,
    signal,
    variables: { input: { search: search.trim() || undefined, page: 0, size: 200 } },
  });
  const directory = validateResponse(data, isSchoolDirectoryResponse, "lcms.school-directory").lcms.schoolDirectory;
  return {
    ...directory,
    items: directory.items.map(mapDirectorySchool),
  };
}

const OVERVIEWS_QUERY = `
  query LcmsSchoolOverviews {
    lcms {
      schoolOverviews { id studentCount assignedStudentCount grades classes { id name grade homeroomTeacher } }
    }
  }
`;

type OverviewRow = Omit<SchoolOverview, "classes"> & { classes: Array<{ id: string; name: string; grade?: string | null; homeroomTeacher?: string | null }> };

/** Classes and student counts of every school in the user's scope. */
export async function getSchoolOverviews(signal?: AbortSignal): Promise<SchoolOverview[]> {
  const data = await graphQlRequest<{ lcms: { schoolOverviews: OverviewRow[] } }>({
    operationName: "LcmsSchoolOverviews",
    portal: "lcms",
    query: OVERVIEWS_QUERY,
    signal,
  });
  return validateResponse(data, isSchoolOverviewsResponse, "lcms.school-overviews").lcms.schoolOverviews.map((school) => ({
    ...school,
    grades: school.grades.map(gradeCode),
    classes: school.classes.map((item) => ({ ...item, grade: item.grade ?? "", homeroomTeacher: item.homeroomTeacher ?? "" })),
  }));
}

function isSchoolOverviewsResponse(value: unknown): value is { lcms: { schoolOverviews: OverviewRow[] } } {
  return isObject(value) && isObject(value.lcms) && Array.isArray(value.lcms.schoolOverviews);
}

export async function getSchoolOperations(schoolId: string, signal?: AbortSignal) {
  const data = await graphQlRequest<{ lcms: { schoolOperations: OperationsWorkspace } }, { input: { schoolId: string } }>({
    operationName: "LcmsSchoolOperations",
    portal: "lcms",
    query: OPERATIONS_QUERY,
    signal,
    variables: { input: { schoolId } },
  });
  return mapOperations(
    validateResponse(data, isSchoolOperationsResponse, "lcms.school-operations").lcms.schoolOperations,
  );
}

/** One page of a school's students; filters run on the server so a school of any size stays fast. */
export async function getSchoolStudents(
  schoolId: string,
  filters: SchoolStudentFilters,
  page: number,
  size: number,
  signal?: AbortSignal,
) {
  const data = await graphQlRequest<{ lcms: { schoolStudents: SchoolStudentPageResponse } }, { input: SchoolStudentFilters & { schoolId: string; page: number; size: number } }>({
    operationName: "LcmsSchoolStudents",
    portal: "lcms",
    query: STUDENTS_QUERY,
    signal,
    variables: {
      input: {
        schoolId,
        search: filters.search?.trim() || undefined,
        grade: filters.grade || undefined,
        className: filters.className || undefined,
        status: filters.status,
        page,
        size,
      },
    },
  });
  const result = validateResponse(data, isSchoolStudentsResponse, "lcms.school-students").lcms.schoolStudents;
  return { ...result, items: result.items.map(mapSchoolStudent) };
}

// Kept apart from STUDENTS_QUERY so the shared default password is only requested when someone exports the accounts.
const STUDENT_ACCOUNTS_QUERY = `
  query LcmsSchoolStudentAccounts($input: SchoolStudentsInput!) {
    lcms {
      schoolStudents(input: $input) {
        items { code fullName className username }
        hasNext
        studentDefaultPassword
      }
    }
  }
`;

type StudentAccountsPage = { items: Array<Pick<SchoolStudentRow, "code" | "fullName" | "className" | "username">>; hasNext: boolean; studentDefaultPassword?: string | null };

async function getStudentAccountsPage(schoolId: string, page: number, size: number, signal?: AbortSignal) {
  const data = await graphQlRequest<{ lcms: { schoolStudents: StudentAccountsPage } }, { input: { schoolId: string; page: number; size: number } }>({
    operationName: "LcmsSchoolStudentAccounts",
    portal: "lcms",
    query: STUDENT_ACCOUNTS_QUERY,
    signal,
    variables: { input: { schoolId, page, size } },
  });
  return validateResponse(data, isStudentAccountsResponse, "lcms.school-student-accounts").lcms.schoolStudents;
}

function isStudentAccountsResponse(value: unknown): value is { lcms: { schoolStudents: StudentAccountsPage } } {
  return isObject(value) && isObject(value.lcms) && isObject(value.lcms.schoolStudents) &&
    Array.isArray(value.lcms.schoolStudents.items) && typeof value.lcms.schoolStudents.hasNext === "boolean";
}

/** The password every student account starts on and is reset to; null when the caller may not manage students. */
export async function getStudentDefaultPassword(schoolId: string, signal?: AbortSignal) {
  return (await getStudentAccountsPage(schoolId, 0, 1, signal)).studentDefaultPassword ?? null;
}

/**
 * Every login of a school, read page by page (the server caps a page at 200). Passwords are stored hashed, so the
 * list carries the shared default password: it is wrong for a student who changed theirs until a teacher resets it.
 */
export async function getSchoolStudentAccounts(schoolId: string, signal?: AbortSignal): Promise<CredentialRow[]> {
  const rows: CredentialRow[] = [];
  for (let page = 0; ; page += 1) {
    const result = await getStudentAccountsPage(schoolId, page, STUDENT_ACCOUNTS_PAGE_SIZE, signal);
    const password = result.studentDefaultPassword;
    if (!password) throw new Error("Tài khoản của bạn không có quyền tải danh sách tài khoản học sinh.");
    for (const item of result.items) {
      if (item.username) rows.push({ code: item.code ?? "", fullName: item.fullName, className: item.className ?? "", username: item.username, password });
    }
    if (!result.hasNext) return rows;
  }
}

function isSchoolStudentsResponse(value: unknown): value is { lcms: { schoolStudents: SchoolStudentPageResponse } } {
  return isObject(value) && isObject(value.lcms) && isObject(value.lcms.schoolStudents) &&
    Array.isArray(value.lcms.schoolStudents.items) && isObject(value.lcms.schoolStudents.stats) &&
    typeof value.lcms.schoolStudents.totalItems === "number";
}

function isSchoolDirectoryResponse(value: unknown): value is { lcms: { schoolDirectory: DirectoryWorkspace } } {
  return isObject(value) && isObject(value.lcms) && isObject(value.lcms.schoolDirectory) &&
    Array.isArray(value.lcms.schoolDirectory.items) && typeof value.lcms.schoolDirectory.page === "number" &&
    typeof value.lcms.schoolDirectory.totalItems === "number";
}

function isSchoolOperationsResponse(value: unknown): value is { lcms: { schoolOperations: OperationsWorkspace } } {
  if (!isObject(value) || !isObject(value.lcms) || !isObject(value.lcms.schoolOperations)) return false;
  const workspace = value.lcms.schoolOperations;
  return isObject(workspace.school) && isObject(workspace.summary) && isObject(workspace.permissions) &&
    Array.isArray(workspace.academicYears) && Array.isArray(workspace.grades) &&
    Array.isArray(workspace.classes) && Array.isArray(workspace.subjects);
}
