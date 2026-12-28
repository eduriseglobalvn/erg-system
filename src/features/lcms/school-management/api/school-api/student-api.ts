import { apiRequest } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import { graphQlRequest } from "@/lib/graphql-client";

import {
  GRAPHQL_MAX_BATCH_SIZE,
  createIdempotencyKey,
  isBulkStudentImportResult,
  isOperationalStudentRecord,
  mapStudentInput,
  readMutationRecord,
} from "@/features/lcms/school-management/api/school-api/shared";

import type {
  BulkStudentImportResult,
  OperationalStudentRecord,
  SchoolClassInput,
  SchoolStudentAccountInput,
  SchoolStudentInput,
} from "@/features/lcms/school-management/api/school-api/types";

const STUDENT_RESPONSE_FIELDS = `id tenantId schoolId academicClassId studentCode fullName username authUserId email gender birthday phone address parentName parentPhone parentEmail parentRelationship enrollmentDate note status version updatedAt`;

const CREATE_STUDENT_MUTATION = `
  mutation LcmsCreateSchoolStudent($input: CreateSchoolStudentInput!) {
    createSchoolStudent(input: $input) { ${STUDENT_RESPONSE_FIELDS} }
  }
`;
const UPDATE_STUDENT_MUTATION = `
  mutation LcmsUpdateSchoolStudent($input: UpdateSchoolStudentInput!) {
    updateSchoolStudent(input: $input) { ${STUDENT_RESPONSE_FIELDS} }
  }
`;
const ARCHIVE_STUDENT_MUTATION = `
  mutation LcmsArchiveSchoolStudent($input: ArchiveSchoolStudentInput!) {
    archiveSchoolStudent(input: $input) { ${STUDENT_RESPONSE_FIELDS} }
  }
`;
const IMPORT_STUDENTS_MUTATION = `
  mutation LcmsImportSchoolStudents($input: ImportSchoolStudentsInput!) {
    importSchoolStudents(input: $input) {
      idempotencyKey requested created replayed
      items { ${STUDENT_RESPONSE_FIELDS} }
    }
  }
`;

export async function createSchoolStudent(schoolId: string, input: SchoolStudentInput, signal?: AbortSignal) {
  const data = await graphQlRequest<{ createSchoolStudent: OperationalStudentRecord }, { input: Record<string, unknown> }>({
    operationName: "LcmsCreateSchoolStudent",
    portal: "lcms",
    query: CREATE_STUDENT_MUTATION,
    signal,
    variables: { input: { schoolId, ...mapStudentInput(input, "studentCode", "fullName") } },
  });
  return readMutationRecord(data, "createSchoolStudent", isOperationalStudentRecord, "lcms.create-school-student");
}

export async function updateSchoolStudent(schoolId: string, studentId: string, version: number, input: Partial<SchoolStudentInput>, signal?: AbortSignal) {
  const data = await graphQlRequest<{ updateSchoolStudent: OperationalStudentRecord }, { input: Record<string, unknown> }>({
    operationName: "LcmsUpdateSchoolStudent",
    portal: "lcms",
    query: UPDATE_STUDENT_MUTATION,
    signal,
    variables: { input: { schoolId, studentId, version: String(version), ...mapStudentInput(input), ...(input.parentPhone === "" ? { parentPhone: "" } : {}) } }, // "" clears it
  });
  return readMutationRecord(data, "updateSchoolStudent", isOperationalStudentRecord, "lcms.update-school-student");
}

const DECIDE_STUDENT_FIELDS = `id status version`;
const APPROVE_STUDENT_MUTATION = `
  mutation LcmsApproveSchoolStudent($input: DecideSchoolStudentInput!) {
    approveSchoolStudent(input: $input) { ${DECIDE_STUDENT_FIELDS} }
  }
`;
const REJECT_STUDENT_MUTATION = `
  mutation LcmsRejectSchoolStudent($input: DecideSchoolStudentInput!) {
    rejectSchoolStudent(input: $input) { ${DECIDE_STUDENT_FIELDS} }
  }
`;

/** The academic office approves (login enabled) or rejects (archived) a student a teacher added. */
export async function decidePendingSchoolStudent(schoolId: string, studentId: string, approve: boolean, signal?: AbortSignal) {
  type Decided = { id: string; status: string };
  const variables = { input: { schoolId, studentId } };
  if (approve) {
    const data = await graphQlRequest<{ approveSchoolStudent: Decided }, typeof variables>({
      operationName: "LcmsApproveSchoolStudent",
      portal: "lcms",
      query: APPROVE_STUDENT_MUTATION,
      signal,
      variables,
    });
    return data.approveSchoolStudent;
  }
  const data = await graphQlRequest<{ rejectSchoolStudent: Decided }, typeof variables>({
    operationName: "LcmsRejectSchoolStudent",
    portal: "lcms",
    query: REJECT_STUDENT_MUTATION,
    signal,
    variables,
  });
  return data.rejectSchoolStudent;
}

const DEACTIVATE_STUDENT_MUTATION = `
  mutation LcmsDeactivateSchoolStudent($input: DecideSchoolStudentInput!) {
    deactivateSchoolStudent(input: $input) { ${DECIDE_STUDENT_FIELDS} }
  }
`;
const RESTORE_STUDENT_MUTATION = `
  mutation LcmsRestoreSchoolStudent($input: DecideSchoolStudentInput!) {
    restoreSchoolStudent(input: $input) { ${DECIDE_STUDENT_FIELDS} }
  }
`;
const DECLINE_WITHDRAWAL_MUTATION = `
  mutation LcmsDeclineStudentWithdrawal($input: StudentWithdrawalInput!) {
    cancelStudentWithdrawal(input: $input) { ${DECIDE_STUDENT_FIELDS} }
  }
`;

/**
 * The academic office takes a student off the roll (login locked, gone from the teachers' lists, records kept) or
 * puts one back. Both set a state, so a repeated call changes nothing.
 */
export async function setSchoolStudentOnRoll(schoolId: string, studentId: string, onRoll: boolean, signal?: AbortSignal) {
  const variables = { input: { schoolId, studentId } };
  if (onRoll) {
    await graphQlRequest<unknown, typeof variables>({
      operationName: "LcmsRestoreSchoolStudent",
      portal: "lcms",
      query: RESTORE_STUDENT_MUTATION,
      signal,
      variables,
    });
    return;
  }
  await graphQlRequest<unknown, typeof variables>({
    operationName: "LcmsDeactivateSchoolStudent",
    portal: "lcms",
    query: DEACTIVATE_STUDENT_MUTATION,
    signal,
    variables,
  });
}

/** The academic office turns down a teacher's report that a student left; the student keeps studying. */
export async function declineSchoolStudentWithdrawal(classId: string, studentId: string, signal?: AbortSignal) {
  await graphQlRequest<unknown, { input: { classId: string; studentId: string } }>({
    operationName: "LcmsDeclineStudentWithdrawal",
    portal: "lcms",
    query: DECLINE_WITHDRAWAL_MUTATION,
    signal,
    variables: { input: { classId, studentId } },
  });
}

export async function archiveSchoolStudent(schoolId: string, studentId: string, version: number, signal?: AbortSignal) {
  const data = await graphQlRequest<{ archiveSchoolStudent: OperationalStudentRecord }, { input: Record<string, unknown> }>({
    operationName: "LcmsArchiveSchoolStudent",
    portal: "lcms",
    query: ARCHIVE_STUDENT_MUTATION,
    signal,
    variables: { input: { schoolId, studentId, version: String(version) } },
  });
  return readMutationRecord(data, "archiveSchoolStudent", isOperationalStudentRecord, "lcms.archive-school-student");
}


/**
 * Imports students and creates their login accounts (REST, because the password must not travel in GraphQL
 * variables). Students already on the roster get the account attached; ones that already have a login are left alone.
 * One request = one transaction: `classes` are created first and a row whose academicClassId is one of their names
 * joins it; if any row fails nothing stays (no half-imported classes, students or logins).
 */
export async function importSchoolStudentsWithAccounts(schoolId: string, items: Array<SchoolStudentInput | SchoolStudentAccountInput>, classes: SchoolClassInput[] = []): Promise<BulkStudentImportResult> {
  const result = await apiRequest<BulkStudentImportResult>(API_ENDPOINTS.lcms.schoolStudentsImport(schoolId), {
    method: "POST",
    body: JSON.stringify({ items: items.map((item) => mapStudentInput(item, "studentCode", "fullName")), classes }),
  });
  return { ...result, items: result.items ?? [], replayedStudentIds: result.replayedStudentIds ?? [] };
}

export async function importSchoolStudents(schoolId: string, items: SchoolStudentInput[], idempotencyKey = createIdempotencyKey(), signal?: AbortSignal): Promise<BulkStudentImportResult> {
  if (items.length <= GRAPHQL_MAX_BATCH_SIZE) {
    const data = await graphQlRequest<{ importSchoolStudents: BulkStudentImportResult }, { input: Record<string, unknown> }>({
      operationName: "LcmsImportSchoolStudents",
      portal: "lcms",
      query: IMPORT_STUDENTS_MUTATION,
      signal,
      variables: {
        input: {
          schoolId,
          idempotencyKey,
          items: items.map((item) => mapStudentInput(item, "studentCode", "fullName")),
        },
      },
    });
    return readMutationRecord(data, "importSchoolStudents", isBulkStudentImportResult, "lcms.import-school-students");
  }

  const results: BulkStudentImportResult[] = [];
  for (let i = 0; i < items.length; i += GRAPHQL_MAX_BATCH_SIZE) {
    const chunk = items.slice(i, i + GRAPHQL_MAX_BATCH_SIZE);
    const chunkKey = `${idempotencyKey}-b${Math.floor(i / GRAPHQL_MAX_BATCH_SIZE)}`;
    const data = await graphQlRequest<{ importSchoolStudents: BulkStudentImportResult }, { input: Record<string, unknown> }>({
      operationName: "LcmsImportSchoolStudents",
      portal: "lcms",
      query: IMPORT_STUDENTS_MUTATION,
      signal,
      variables: {
        input: {
          schoolId,
          idempotencyKey: chunkKey,
          items: chunk.map((item) => mapStudentInput(item, "studentCode", "fullName")),
        },
      },
    });
    const res = readMutationRecord(data, "importSchoolStudents", isBulkStudentImportResult, "lcms.import-school-students");
    results.push(res);
  }

  return {
    idempotencyKey,
    requested: items.length,
    created: results.reduce((acc, r) => acc + (r.created || 0), 0),
    replayed: results.reduce((acc, r) => acc + (r.replayed || 0), 0),
    items: results.flatMap((r) => r.items || []),
  };
}
