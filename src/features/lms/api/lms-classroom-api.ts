import type {
  ClassroomSnapshot,
  ClassroomStudent,
  StudentStatus,
} from "@/domain/school/classroom-types";
import { getDefaultTenantId, graphQlRequest, type GraphQlPage } from "@/lib/graphql-client";
import {
  isLmsEntity,
  isLmsGraphQlPage,
  withTenant,
  type LmsAssignment,
  type LmsStudent,
} from "@/features/lms/api/lms-graphql-shared";
import { isObject, validateResponse } from "@/lib/validate-response";
import { formatShortDateTimeVi } from "@/features/lms/api/lms-date-label";
import { nameInitials } from "@/domain/formatters/format-initials";
import { DEFAULT_MENTOR_NOTE, NO_ASSIGNMENT_LABEL, NO_ATTEMPT_LABEL, NO_UPDATE_LABEL } from "@/domain/school/classroom-types";
import { sortByStudentName } from "@/domain/school/student-name-order";

export type LmsClassWorkspaceInput = {
  tenantId?: string;
  classId: string;
  schoolId?: string;
  studentStatus?: string;
  page?: number;
  size?: number;
  assignmentStatus?: string;
  assignmentPage?: number;
  assignmentSize?: number;
};

export type LmsClassInfo = {
  id: string;
  schoolId?: string | null;
  name?: string | null;
  grade?: string | null;
  academicYear?: string | null;
  status?: string | null;
  homeroomTeacherId?: string | null;
  studentCount?: number | null;
  assignmentCount?: number | null;
  updatedAt?: string | null;
};

export type LmsScoreSummary = {
  completedAttemptCount?: number | null;
  attemptedStudentCount?: number | null;
  averagePercent?: number | null;
  bestPercent?: number | null;
};

export type LmsRiskSummary = {
  missingOverdueStudentCount?: number | null;
  lowScoreStudentCount?: number | null;
  inactiveStudentCount?: number | null;
};

export type LmsClassWorkspace = {
  tenantId?: string | null;
  classInfo: LmsClassInfo;
  scoreSummary?: LmsScoreSummary | null;
  riskSummary?: LmsRiskSummary | null;
  students: GraphQlPage<LmsStudent>;
  assignments: GraphQlPage<LmsAssignment>;
};

const LmsClassWorkspaceDocument = `
query LmsClassWorkspace($input: ClassWorkspaceInput!) {
  lms {
    classWorkspace(input: $input) {
      tenantId
      classInfo {
        id
        schoolId
        name
        grade
        academicYear
        status
        homeroomTeacherId
        studentCount
        assignmentCount
        updatedAt
      }
      scoreSummary {
        completedAttemptCount
        attemptedStudentCount
        averagePercent
        bestPercent
      }
      riskSummary {
        missingOverdueStudentCount
        lowScoreStudentCount
        inactiveStudentCount
      }
      students {
        items {
          id
          schoolId
          academicClassId
          studentCode
          fullName
          username
          authUserId
          email
          status
          updatedAt
          averagePercent
          completedAssignmentCount
          currentAssignmentTitle
          currentAttemptStatus
          loginDisabled
          withdrawalRequestedAt
          withdrawalReason
        }
        page
        size
        totalItems
        totalPages
        hasNext
        hasPrevious
      }
      assignments {
        items {
          id
          academicClassId
          quizId
          subjectId
          dueAt
          status
          assignedBy
          recipientMode
          title
          resources {
            quizId
            quizVersionId
            quizVersionLabel
            orderIndex
          }
          createdAt
          updatedAt
        }
        page
        size
        totalItems
        totalPages
        hasNext
        hasPrevious
      }
    }
  }
}
`;

export async function loadLmsClassWorkspace(input: LmsClassWorkspaceInput, signal?: AbortSignal) {
  const response = await graphQlRequest<{ lms: { classWorkspace: LmsClassWorkspace } }, { input: LmsClassWorkspaceInput }>({
    operationName: "LmsClassWorkspace",
    portal: "lms",
    query: LmsClassWorkspaceDocument,
    signal,
    tenantId: input.tenantId ?? getDefaultTenantId(),
    variables: { input: withTenant(input) },
  });

  return validateResponse(response, isLmsClassWorkspaceResponse, "lms.class-workspace").lms.classWorkspace;
}

/** What the student lists need of a class: a class workspace has it, and so does each entry of `loadLmsClassRosters`. */
export type LmsClassRoster = { classInfo: Pick<LmsClassInfo, "id" | "schoolId" | "name" | "grade">; students: { items: LmsStudent[] } };

function isLmsClassWorkspaceResponse(
  value: unknown,
): value is { lms: { classWorkspace: LmsClassWorkspace } } {
  if (!isObject(value) || !isObject(value.lms) || !isObject(value.lms.classWorkspace)) return false;
  const workspace = value.lms.classWorkspace;
  return isLmsEntity(workspace.classInfo) &&
    isLmsGraphQlPage(workspace.students, isLmsEntity) &&
    isLmsGraphQlPage(workspace.assignments, isLmsEntity);
}

export function mapClassWorkspaceToStudents(
  workspace: LmsClassRoster,
  selectedClass?: ClassroomSnapshot,
): ClassroomStudent[] {
  const classInfo = workspace.classInfo;
  const schoolName = selectedClass?.schoolName ?? classInfo.schoolId ?? "ERG Learning";
  const className = classInfo.name || selectedClass?.className || classInfo.id;
  const gradeLabel = gradeLabelFor(classInfo.grade, selectedClass?.gradeLabel);

  return sortByStudentName(workspace.students.items.map((student) => {
    const status = mapStudentStatus(student.status);
    return {
      id: student.id,
      name: student.fullName || student.username || student.studentCode || student.id,
      schoolId: student.schoolId || classInfo.schoolId || selectedClass?.schoolId || "",
      schoolName,
      classId: student.academicClassId || classInfo.id,
      className,
      gradeLabel,
      studentCode: student.studentCode || undefined,
      username: student.username || undefined,
      avatarSeed: initials(student.fullName || student.username || student.studentCode || student.id),
      // Per student: the assignment of their newest attempt (BUG-C-013), not the class list.
      currentAssignment: student.currentAssignmentTitle?.trim() || NO_ASSIGNMENT_LABEL,
      currentStage: attemptStage(student.currentAttemptStatus),
      // The API has no per-student progress; this is a status-based placeholder, so the UI shows "—" (hasProgressData=false).
      progressRate: status === "ahead" ? 88 : status === "steady" ? 62 : 28,
      hasProgressData: false,
      // Per student (latest hand-in per assignment, averaged by the backend); 0 when none or no lms.grade.read.
      averageScore: Math.round(student.averagePercent ?? 0),
      streakDays: 0,
      completedAssignments: student.completedAssignmentCount ?? 0,
      status,
      pendingApproval: student.status?.toUpperCase() === "PENDING_APPROVAL",
      loginDisabled: student.loginDisabled === true,
      withdrawalRequested: Boolean(student.withdrawalRequestedAt),
      withdrawalReason: student.withdrawalReason || undefined,
      mentorNote: student.status?.toLowerCase() === "inactive" ? "Cần kiểm tra trạng thái tài khoản học sinh." : DEFAULT_MENTOR_NOTE,
      lastActivity: student.updatedAt ? formatDateLabel(student.updatedAt) : NO_UPDATE_LABEL,
    };
  }), (student) => student.name);
}

export function formatDateLabel(value: string) {
  return formatShortDateTimeVi(value) || "Mới cập nhật";
}

function gradeLabelFor(value?: string | number | null, fallback?: string) {
  if (value == null || value === "") return fallback ?? "Toàn hệ thống";
  const str = String(value);
  const grade = str.replace(/^grade[-_]?/i, "");
  return grade ? `Khối ${grade}` : fallback ?? "Toàn hệ thống";
}

function initials(value: string) {
  return nameInitials(value);
}

/** Where the student is with their newest attempt; the roster's own updatedAt only says when the profile was edited. */
function attemptStage(status?: string | null) {
  const normalized = status?.toLowerCase();
  if (!normalized) return NO_ATTEMPT_LABEL;
  return normalized === "in_progress" || normalized === "started" ? "Đang làm" : "Đã nộp";
}

function mapStudentStatus(status: string | null | undefined): StudentStatus {
  const normalized = status?.toLowerCase();
  if (normalized === "inactive" || normalized === "blocked" || normalized === "pending") return "support";
  if (normalized === "excellent" || normalized === "ahead") return "ahead";
  if (normalized === "active" || normalized === "steady") return "steady";
  return "steady";
}

