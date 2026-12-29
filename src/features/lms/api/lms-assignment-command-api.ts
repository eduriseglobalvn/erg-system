import { apiRequest } from "@/lib/api-client";
import { hasApiBase } from "@/lib/api-client";
import { getDefaultTenantId, type GraphQlPortal, graphQlRequest } from "@/lib/graphql-client";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import { isNonEmptyString, isObject, validateResponse } from "@/lib/validate-response";
import type { AssignmentKind, ReassignPreview } from "@/features/lms/components/assignment-kind";

export type CreateLmsAssignmentInput = {
  /** Omitted: the server names it after the first quiz's topic. */
  title?: string;
  /** Identical assignments created at once, numbered "(1)".."(N)" by the server; absent = 1. */
  copies?: number;
  quizIds: string[];
  recipientMode: "class" | "group" | "students";
  classId?: string | null;
  groupId?: string | null;
  studentIds?: string[];
  startAt?: string | null;
  dueAt?: string | null;
  /** training (redo freely, best counts) or testing (one attempt); the server ignores attemptLimit now. */
  kind: AssignmentKind;
  maxDurationMinutes?: number | null;
  teacherNote?: string | null;
  /** Extra work: kept out of the main average and overdue lists, its XP capped per week. */
  supplementary?: boolean;
  idempotencyKey: string;
};

export type UpdateLmsAssignmentInput = {
  assignmentId: string;
  title?: string | null;
  startAt?: string | null;
  dueAt?: string | null;
  attemptLimit?: number | null;
  maxDurationMinutes?: number | null;
  teacherNote?: string | null;
  status?: string | null;
  /** Ends the assignment at the server's current time and collects the attempts still running. */
  endNow?: boolean;
};

export type UpdateLmsAssignmentRecipientsInput = {
  assignmentId: string;
  recipientMode: "class" | "group" | "students";
  classId?: string | null;
  groupId?: string | null;
  studentIds?: string[];
};

export type LmsAssignmentResourceResponse = {
  quizId: string;
  quizVersionId: string;
  quizVersionLabel: string;
};

export type CreateLmsAssignmentResult = {
  assignmentId: string;
  recipientCount: number;
  resources: LmsAssignmentResourceResponse[];
};

export type LmsStudentGroupInput = {
  name: string;
  classId?: string | null;
  note?: string | null;
  color?: string | null;
  studentIds: string[];
};

export type LmsStudentGroupResult = {
  groupId: string;
  name: string;
  classId?: string | null;
  note?: string | null;
  color?: string | null;
  studentCount: number;
};

export type LmsStudentGroup = {
  id: string;
  name: string;
  classId?: string | null;
  note?: string | null;
  color?: string | null;
  ownerUserId?: string | null;
  studentIds: string[];
  studentCount: number;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type LmsStudentGroupWorkspace = {
  tenantId: string;
  groups: LmsStudentGroup[];
};

type StudentGroupsGraphQlResponse = {
  lms: {
    studentGroups: LmsStudentGroupWorkspace;
  };
};

const StudentGroupsDocument = `
query LmsStudentGroups($tenantId: String, $classId: String) {
  lms {
    studentGroups(input: { tenantId: $tenantId, classId: $classId }) {
      tenantId
      groups {
        id
        name
        classId
        note
        color
        ownerUserId
        studentIds
        studentCount
        createdAt
        updatedAt
      }
    }
  }
}
`;

export async function createLmsAssignment(input: CreateLmsAssignmentInput): Promise<CreateLmsAssignmentResult> {
  const response = await apiRequest<CreateLmsAssignmentResult>(API_ENDPOINTS.lms.assignments, {
    body: JSON.stringify({
      classId: input.classId,
      copies: input.copies,
      dueAt: input.dueAt,
      groupId: input.groupId,
      kind: input.kind,
      maxDurationMinutes: input.maxDurationMinutes,
      quizIds: input.quizIds,
      recipientMode: input.recipientMode,
      startAt: input.startAt,
      studentIds: input.studentIds ?? [],
      supplementary: input.supplementary,
      teacherNote: input.teacherNote,
      title: input.title,
    }),
    headers: {
      "X-Idempotency-Key": input.idempotencyKey,
    },
    method: "POST",
    portal: "lms",
  });
  return validateResponse(response, isAssignmentResult, "lms.assignment.create");
}

export async function loadReassignPreview(classId: string, quizId: string, signal?: AbortSignal): Promise<ReassignPreview> {
  const response = await apiRequest<ReassignPreview>(API_ENDPOINTS.lms.assignmentReassignPreview(classId, quizId), { portal: "lms", signal });
  return validateResponse(response, (value): value is ReassignPreview => isObject(value) && typeof value.earlierCount === "number", "lms.assignment.reassign-preview");
}

export async function updateLmsAssignment(input: UpdateLmsAssignmentInput): Promise<void> {
  await apiRequest<void>(API_ENDPOINTS.lms.assignment(input.assignmentId), {
    body: JSON.stringify({
      attemptLimit: input.attemptLimit,
      dueAt: input.dueAt,
      endNow: input.endNow,
      maxDurationMinutes: input.maxDurationMinutes,
      startAt: input.startAt,
      status: input.status,
      teacherNote: input.teacherNote,
      title: input.title,
    }),
    method: "PATCH",
    portal: "lms",
  });
}

export async function updateLmsAssignmentRecipients(input: UpdateLmsAssignmentRecipientsInput): Promise<CreateLmsAssignmentResult> {
  const response = await apiRequest<CreateLmsAssignmentResult>(API_ENDPOINTS.lms.assignmentRecipients(input.assignmentId), {
    body: JSON.stringify({
      classId: input.classId,
      groupId: input.groupId,
      recipientMode: input.recipientMode,
      studentIds: input.studentIds ?? [],
    }),
    method: "PUT",
    portal: "lms",
  });
  return validateResponse(response, isAssignmentResult, "lms.assignment.recipients");
}

/** purgeResults: also drop the attempts already handed in (otherwise 409 when any exist). */
export async function deleteLmsAssignment(assignmentId: string, purgeResults = false): Promise<void> {
  const url = API_ENDPOINTS.lms.assignment(assignmentId);
  await apiRequest<void>(purgeResults ? `${url}?purgeResults=true` : url, {
    method: "DELETE",
    portal: "lms",
  });
}

export async function loadLmsStudentGroups(input: {
  tenantId?: string;
  classId?: string | null;
  /** Session the request runs on; admin screens pass "lcms". */
  portal?: GraphQlPortal;
} = {}, signal?: AbortSignal): Promise<LmsStudentGroupWorkspace> {
  const tenantId = input.tenantId ?? getDefaultTenantId();
  if (!hasApiBase()) {
    return {
      groups: [],
      tenantId,
    };
  }

  const response = await graphQlRequest<
    StudentGroupsGraphQlResponse,
    { tenantId: string; classId?: string | null }
  >({
    operationName: "LmsStudentGroups",
    portal: input.portal ?? "lms",
    query: StudentGroupsDocument,
    signal,
    tenantId,
    variables: {
      classId: input.classId ?? null,
      tenantId,
    },
  });

  return validateResponse(response, isStudentGroupsResponse, "lms.student-groups").lms.studentGroups;
}

function isAssignmentResult(value: unknown): value is CreateLmsAssignmentResult {
  return isObject(value)
    && isNonEmptyString(value.assignmentId)
    && typeof value.recipientCount === "number"
    && Array.isArray(value.resources);
}

function isStudentGroupsResponse(value: unknown): value is StudentGroupsGraphQlResponse {
  if (!isObject(value) || !isObject(value.lms) || !isObject(value.lms.studentGroups)) return false;
  return isNonEmptyString(value.lms.studentGroups.tenantId) && Array.isArray(value.lms.studentGroups.groups);
}

export async function createLmsStudentGroup(input: LmsStudentGroupInput): Promise<LmsStudentGroupResult> {
  return apiRequest<LmsStudentGroupResult>(API_ENDPOINTS.lms.studentGroups, {
    body: JSON.stringify(input),
    method: "POST",
    portal: "lms",
  });
}

export async function updateLmsStudentGroup(groupId: string, input: LmsStudentGroupInput): Promise<LmsStudentGroupResult> {
  return apiRequest<LmsStudentGroupResult>(API_ENDPOINTS.lms.studentGroup(groupId), {
    body: JSON.stringify(input),
    method: "PUT",
    portal: "lms",
  });
}

export async function deleteLmsStudentGroup(groupId: string): Promise<void> {
  await apiRequest<void>(API_ENDPOINTS.lms.studentGroup(groupId), {
    method: "DELETE",
    portal: "lms",
  });
}
