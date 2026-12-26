import { getCurrentElearningViewerSession } from "@/platform/auth/api/elearning-viewer-session";
import type {
  StudentAssignmentStatus,
  StudentDashboardAssignment,
  StudentDashboardProfile,
  StudentTeacherAnnouncement,
} from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { getDefaultTenantId, graphQlRequest } from "@/lib/graphql-client";
import { runtimeFixturesEnabled } from "@/lib/runtime-fixtures";
import type {
  ElearningStudentDashboardQuery,
  ElearningStudentDashboardQueryVariables,
} from "@/lib/api/generated/graphql";
import { isObject, validateResponse } from "@/lib/validate-response";
import ElearningStudentDashboardDocument from "./student-dashboard.graphql?raw";

// Types come from the generated GraphQL contract (src/lib/api/generated/graphql.ts, ERG-018).
// The document lives in student-dashboard.graphql; codegen keeps these in sync with the BE schema.
type ElearningStudentDashboardResponse = ElearningStudentDashboardQuery;
type ElearningStudentDashboardDTO = ElearningStudentDashboardQuery["elearning"]["studentDashboard"];

export type StudentDashboardApiData = {
  assignments: StudentDashboardAssignment[];
  /** The backend has more assignments than it returned: ask again with a larger assignmentLimit. */
  assignmentsHasMore: boolean;
  profile: StudentDashboardProfile;
  teacherAnnouncements: StudentTeacherAnnouncement[];
};

export async function loadStudentDashboardData({
  assignmentLimit,
  signal,
  tenantId = getDefaultTenantId(),
}: { assignmentLimit?: number; signal?: AbortSignal; tenantId?: string } = {}): Promise<StudentDashboardApiData> {
  const session = getCurrentElearningViewerSession();

  if (import.meta.env.DEV && runtimeFixturesEnabled()) {
    const fixtures = await import("@/test/fixtures/mock-student-dashboard");
    return {
      assignments: fixtures.studentAssignments,
      assignmentsHasMore: false,
      profile: mergeProfileSession(fixtures.studentDashboardProfile, session),
      teacherAnnouncements: fixtures.studentTeacherAnnouncements,
    };
  }

  const response = await graphQlRequest<
    ElearningStudentDashboardResponse,
    ElearningStudentDashboardQueryVariables & Record<string, unknown>
  >({
    operationName: "ElearningStudentDashboard",
    optionalFields: ["startAt", "retakeGranted", "className", "schoolName"],
    portal: "elearning",
    query: ElearningStudentDashboardDocument,
    signal,
    variables: {
      input: {
        tenantId,
        ...(assignmentLimit ? { assignmentLimit } : {}),
      },
    },
  });
  const dashboardResponse = validateResponse(response, isStudentDashboardResponse, "elearning.student-dashboard");
  return mapStudentDashboard(dashboardResponse.elearning.studentDashboard, session);
}

function isStudentDashboardResponse(value: unknown): value is ElearningStudentDashboardResponse {
  if (!isObject(value) || !isObject(value.elearning) || !isObject(value.elearning.studentDashboard)) return false;
  const dashboard = value.elearning.studentDashboard;
  if (
    typeof dashboard.tenantId !== "string" ||
    !isObject(dashboard.viewer) ||
    typeof dashboard.viewer.userId !== "string" ||
    typeof dashboard.viewer.tenantId !== "string" ||
    !isObject(dashboard.profile) ||
    typeof dashboard.profile.userId !== "string" ||
    !isObject(dashboard.summary) ||
    !Array.isArray(dashboard.courses) ||
    !Array.isArray(dashboard.assignments) ||
    !Array.isArray(dashboard.nextActions) ||
    !Array.isArray(dashboard.announcements)
  ) return false;

  return dashboard.courses.every(hasStringIdAndTitle) &&
    dashboard.assignments.every(hasStringIdAndTitle) &&
    dashboard.nextActions.every((action) =>
      isObject(action) && typeof action.id === "string" && typeof action.kind === "string" && typeof action.label === "string") &&
    dashboard.announcements.every((announcement) =>
      isObject(announcement) &&
      typeof announcement.id === "string" &&
      typeof announcement.title === "string" &&
      typeof announcement.pinned === "boolean");
}

function hasStringIdAndTitle(value: unknown) {
  return isObject(value) && typeof value.id === "string" && typeof value.title === "string";
}

function mapStudentDashboard(
  dashboard: ElearningStudentDashboardDTO,
  session: ReturnType<typeof getCurrentElearningViewerSession>,
): StudentDashboardApiData {
  const assignments = (dashboard.assignments ?? []).filter(hasId).map((assignment) => mapAssignment(assignment, dashboard));
  const announcements = (dashboard.announcements ?? []).filter(hasId).map((announcement) => mapAnnouncement(announcement, dashboard));

  return {
    assignments,
    assignmentsHasMore: dashboard.assignmentsHasMore === true,
    profile: mergeProfileSession(
      mapProfile(dashboard, assignments.length),
      session,
    ),
    teacherAnnouncements: announcements,
  };
}

/** "7A" / "Lớp 10C2" -> "Khối 7" / "Khối 10"; "" when the name has no leading grade (ids, teacher titles). */
export function gradeLabelFromClassName(className: string | null | undefined): string {
  const grade = /^(?:lớp\s*)?(\d{1,2})(?:[\s._-]?\p{L}\w{0,3})?$/iu.exec((className ?? "").trim())?.[1];
  return grade ? `Khối ${Number(grade)}` : "";
}

function mergeProfileSession(
  baseProfile: StudentDashboardProfile,
  session: ReturnType<typeof getCurrentElearningViewerSession>,
): StudentDashboardProfile {
  if (!session) return baseProfile;

  const isTeacherViewer = session.viewerKind === "teacher";
  return {
    ...baseProfile,
    id: session.id ?? baseProfile.id,
    name: session.name ?? baseProfile.name,
    // A student who signed in on the staff page has a job title there, not a class: the dashboard names the class and school itself.
    className: isTeacherViewer ? baseProfile.className : session.className || baseProfile.className,
    schoolName: (isTeacherViewer ? "" : session.schoolName) || baseProfile.schoolName,
    // Only ever the grade scope of the ranking: a job title here became the «Giáo viên» scope tab (BUG-G-018). Empty lets the board name the grade.
    gradeLabel: gradeLabelFromClassName(isTeacherViewer ? baseProfile.className : session.className || baseProfile.className),
    homeroomTeacher: isTeacherViewer ? "Tự truy cập Elearning" : baseProfile.homeroomTeacher,
  };
}

function mapProfile(
  dashboard: ElearningStudentDashboardDTO,
  assignmentCount: number,
): StudentDashboardProfile {
  const profile = dashboard.profile;
  const summary = dashboard.summary;
  const scoreSummary = summary?.scoreSummary;
  const activeAssignmentCount = summary?.activeAssignmentCount ?? 0;

  return {
    id: profile?.studentId || profile?.userId || dashboard.viewer.userId || "",
    name: profile?.fullName || "",
    studentCode: profile?.studentCode || undefined,
    className: profile?.className || "",
    schoolName: profile?.schoolName || "",
    gradeLabel: "",
    homeroomTeacher: "",
    averageScore: scoreSummary ? Math.round(scoreSummary.averagePercent ?? 0) : null,
    completedAssignments: scoreSummary?.completedAttemptCount ?? null,
    totalAssignments: activeAssignmentCount || assignmentCount || 0,
    motivationPoints: null,
    weeklyGoalProgress: null,
    classId: profile?.academicClassId || "",
    leaderboardEnabled: profile?.leaderboardEnabled === true,
  };
}

function mapAssignment(
  assignment: NonNullable<ElearningStudentDashboardDTO["assignments"]>[number],
  dashboard: ElearningStudentDashboardDTO,
): StudentDashboardAssignment {
  const status = normalizeStatus(assignment, dashboard.summary?.generatedAt);
  const focusNote = dashboard.nextActions?.find((action) => action.targetId === assignment.id)?.label;
  // Latest handed-in attempt, 0-100. Practice counts the best one (bestScorePercent); a test has only one.
  const scorePercent = typeof assignment.scorePercent === "number" ? Math.round(assignment.scorePercent) : null;
  const submittedLabel = assignment.submittedAt ? formatDateTimeVi(assignment.submittedAt) : "";

  return {
    id: assignment.id,
    ...(assignment.quizId ? { quizId: assignment.quizId } : {}),
    title: assignment.title,
    status,
    progressRate: null,
    answeredCount: assignment.answeredCount ?? null,
    totalQuestions: assignment.totalQuestions ?? assignment.questionCount ?? null,
    correctCount: assignment.correctCount ?? null,
    score: assignment.score ?? scorePercent,
    maxScore: assignment.score != null && assignment.maxScore ? assignment.maxScore : scorePercent === null ? null : 100,
    ...(assignment.subjectName ? { subjectLabel: assignment.subjectName } : {}),
    ...(assignment.teacherName ? { teacherName: assignment.teacherName } : {}),
    ...(assignment.kind === "PRACTICE" || assignment.kind === "TEST" ? { kind: assignment.kind } : {}),
    estimatedMinutes: assignment.estimatedMinutes ?? null,
    attemptCount: assignment.attemptCount,
    bestScorePercent: typeof assignment.bestScorePercent === "number" ? Math.round(assignment.bestScorePercent) : null,
    resultsAvailableAt: assignment.resultsAvailableAt ?? null,
    onTime: assignment.onTime ?? null,
    minutesBeforeDue: assignment.minutesBeforeDue ?? null,
    xpReward: assignment.xpReward,
    closed: assignment.closed,
    ...(assignment.retakeGranted ? { retakeGranted: true } : {}),
    ...(assignment.dueAt ? { dueAt: assignment.dueAt } : {}),
    ...(assignment.assignedAt ? { assignedAt: assignment.assignedAt } : {}),
    ...(assignment.startAt ? { startAt: assignment.startAt } : {}),
    ...(assignment.submittedAt ? { submittedAt: assignment.submittedAt } : {}),
    dueLabel: assignment.dueAt ? formatDueLabel(assignment.dueAt) : "Chưa có hạn nộp",
    statusLabel: statusLabelFor(status),
    lastActivityLabel: submittedLabel ? `Nộp lúc ${submittedLabel}` : "Chưa có hoạt động",
    ...(focusNote ? { focusNote } : {}),
    attempts: [],
  };
}

function mapAnnouncement(
  announcement: NonNullable<ElearningStudentDashboardDTO["announcements"]>[number],
  dashboard: ElearningStudentDashboardDTO,
): StudentTeacherAnnouncement {
  return {
    id: announcement.id || "announcement",
    title: announcement.title || "Thông báo lớp học",
    content: announcement.content || "",
    targetLabel: dashboard.profile?.academicClassId || undefined,
    createdAtLabel: formatDateTimeLabel(announcement.publishedAt || announcement.updatedAt || ""),
    isPinned: Boolean(announcement.pinned),
  };
}

function hasId<TValue extends { id?: string | null }>(value: TValue): value is TValue & { id: string } {
  return Boolean(value.id);
}

function normalizeStatus(
  assignment: Pick<NonNullable<ElearningStudentDashboardDTO["assignments"]>[number], "status" | "dueAt" | "handedIn" | "retakeGranted" | "submittedAt">,
  nowValue?: string | null,
): StudentAssignmentStatus {
  // The server decides "handed in" from its own state policy; never classify attempt state strings here.
  if (assignment.handedIn) return assignment.retakeGranted ? "not_started" : "submitted";
  const normalized = assignment.status?.toLowerCase() ?? "";
  const nowMs = nowValue ? Date.parse(nowValue) : Number.NaN;
  const dueMs = assignment.dueAt ? Date.parse(assignment.dueAt) : Number.NaN;
  if (Number.isFinite(dueMs) && Number.isFinite(nowMs) && dueMs < nowMs) return assignment.submittedAt ? "submitted" : "overdue"; // an unfinished redo is not missed work
  if (normalized === "in_progress" || normalized === "doing" || normalized === "started") return "in_progress";
  if (normalized === "overdue") return "overdue";
  return "not_started";
}

function statusLabelFor(status: StudentAssignmentStatus) {
  switch (status) {
    case "submitted":
      return "Đã nộp";
    case "in_progress":
      return "Đang làm";
    case "overdue":
      return "Quá hạn";
    default:
      return "Chưa bắt đầu";
  }
}

function formatDueLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Chưa có hạn nộp";
  return `Hạn nộp ${formatDateTimeVi(date)}`;
}

function formatDateTimeLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Chưa có hoạt động";
  return formatDateTimeVi(date);
}
