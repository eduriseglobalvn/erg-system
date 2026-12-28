import { getDefaultTenantId, graphQlRequest } from "@/lib/graphql-client";

export type LmsCreateClassStudentInput = {
  schoolId: string;
  classId: string;
  fullName: string;
  studentCode?: string;
  birthday?: string;
  parentPhone?: string;
};

/** Payload of the existing createSchoolStudent mutation; blank optional fields are dropped (a blank code is issued by the backend). */
export function buildCreateClassStudentPayload(input: LmsCreateClassStudentInput) {
  return {
    schoolId: input.schoolId,
    academicClassId: input.classId,
    fullName: input.fullName.trim(),
    studentCode: input.studentCode?.trim() || undefined,
    birthday: input.birthday?.trim() || undefined,
    parentPhone: input.parentPhone?.trim() || undefined,
    status: "ACTIVE",
  };
}

const LmsCreateClassStudentDocument = `
mutation LmsCreateClassStudent($input: CreateSchoolStudentInput!) {
  createSchoolStudent(input: $input) { id studentCode fullName status }
}
`;

export async function createLmsClassStudent(input: LmsCreateClassStudentInput, signal?: AbortSignal) {
  const response = await graphQlRequest<{ createSchoolStudent: { id: string; status?: string | null } }, { input: Record<string, unknown> }>({
    operationName: "LmsCreateClassStudent",
    portal: "lms",
    query: LmsCreateClassStudentDocument,
    signal,
    tenantId: getDefaultTenantId(),
    variables: { input: { ...buildCreateClassStudentPayload(input), tenantId: getDefaultTenantId() } },
  });
  return response.createSchoolStudent;
}

export type LmsStudentWithdrawalInput = { classId: string; studentId: string; reason?: string };

const LmsRequestStudentWithdrawalDocument = `
mutation LmsRequestStudentWithdrawal($input: StudentWithdrawalInput!) {
  requestStudentWithdrawal(input: $input) { id status }
}
`;

const LmsCancelStudentWithdrawalDocument = `
mutation LmsCancelStudentWithdrawal($input: StudentWithdrawalInput!) {
  cancelStudentWithdrawal(input: $input) { id status }
}
`;

/** The teacher reports that a student of their class left; the academic office then confirms or turns it down. */
export async function requestLmsStudentWithdrawal(input: LmsStudentWithdrawalInput, signal?: AbortSignal) {
  await graphQlRequest<unknown, { input: Record<string, unknown> }>({
    operationName: "LmsRequestStudentWithdrawal",
    portal: "lms",
    query: LmsRequestStudentWithdrawalDocument,
    signal,
    tenantId: getDefaultTenantId(),
    variables: { input: { classId: input.classId, studentId: input.studentId, reason: input.reason?.trim() || undefined, tenantId: getDefaultTenantId() } },
  });
}

/** Takes the report back while it still waits. */
export async function cancelLmsStudentWithdrawal(input: LmsStudentWithdrawalInput, signal?: AbortSignal) {
  await graphQlRequest<unknown, { input: Record<string, unknown> }>({
    operationName: "LmsCancelStudentWithdrawal",
    portal: "lms",
    query: LmsCancelStudentWithdrawalDocument,
    signal,
    tenantId: getDefaultTenantId(),
    variables: { input: { classId: input.classId, studentId: input.studentId, tenantId: getDefaultTenantId() } },
  });
}
