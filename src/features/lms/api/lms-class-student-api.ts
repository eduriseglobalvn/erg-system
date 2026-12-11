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
