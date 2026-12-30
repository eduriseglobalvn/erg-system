export { schoolManagementQueryKeys } from "@/features/lcms/school-management/api/school-api/query-keys";
export type {
  BulkEnrollmentResult,
  BulkStudentImportResult,
  OperationalClassRecord,
  OperationalEnrollmentRecord,
  OperationalStudentRecord,
  SchoolAcademicYearRecord,
  SchoolClassInput,
  SchoolEnrollmentItem,
  SchoolGradeRecord,
  SchoolPermissions,
  SchoolStudentAccountInput,
  SchoolStudentFilters,
  SchoolOverview,
  SchoolStudentInput,
  SchoolStudentStats,
} from "@/features/lcms/school-management/api/school-api/types";
export { GRAPHQL_MAX_BATCH_SIZE } from "@/features/lcms/school-management/api/school-api/shared";
export { fromApiSchoolType, fromApiStatus, toApiSchoolType } from "@/features/lcms/school-management/api/school-api/mappers";
export { getSchoolDirectory, getSchoolOperations, getSchoolOverviews, getSchoolStudentAccounts, getSchoolStudents, getStudentDefaultPassword } from "@/features/lcms/school-management/api/school-api/directory-api";
export { archiveSchoolClass, createSchoolClass, mergeSchoolClasses, updateSchoolClass } from "@/features/lcms/school-management/api/school-api/class-api";
export { getSchoolClassTeachers, setSchoolTeacherClasses } from "@/features/lcms/school-management/api/school-api/class-teachers-api";
export type { SchoolClassTeachers } from "@/features/lcms/school-management/api/school-api/class-teachers-api";
export { archiveSchoolStudent, createSchoolStudent, decidePendingSchoolStudent, declineSchoolStudentWithdrawal, setSchoolStudentOnRoll, importSchoolStudents, importSchoolStudentsWithAccounts, updateSchoolStudent } from "@/features/lcms/school-management/api/school-api/student-api";
export { bulkEnrollSchoolStudents, enrollSchoolStudent } from "@/features/lcms/school-management/api/school-api/enrollment-api";
export {
  activateAcademicYear,
  archiveSchool,
  closeAcademicYear,
  createAcademicYear,
  createGrade,
  createSchool,
  restoreSchool,
  syncDefaultGrades,
  updateAcademicYear,
  updateGrade,
  updateSchool,
} from "@/features/lcms/school-management/api/school-api/school-rest-api";
