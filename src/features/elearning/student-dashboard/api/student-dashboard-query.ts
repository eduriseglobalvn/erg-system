import { gradeLabelFromClassName, loadStudentDashboardData, type StudentDashboardApiData } from "@/features/elearning/student-dashboard/api/student-dashboard-api";
import type { StudentDashboardProfile } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { takeEarly } from "@/lib/query-head-start";
import { persistedQueryMeta, QUERY_POLICIES } from "@/lib/query-policy";

const STUDENT_DASHBOARD_STALE_MS = 30_000;
/** The backend returns this many assignments by default; "Xem thêm" asks for this many more each time. */
export const STUDENT_ASSIGNMENT_PAGE_SIZE = 50;

export type StudentDashboardQueryScope = {
  accountId?: string | null;
  /** Above the default page the limit joins the key, under the workspace prefix that invalidation targets. */
  assignmentLimit?: number;
  tenantId: string;
};

type StudentDashboardLoadingViewer = {
  className?: string;
  id?: string;
  name?: string;
  schoolName?: string;
  title?: string;
  viewerKind?: "student" | "teacher";
};

export function createStudentDashboardLoadingProfile(
  viewer: StudentDashboardLoadingViewer | null | undefined,
): StudentDashboardProfile {
  return {
    id: viewer?.id ?? "",
    name: viewer?.name ?? "",
    className: viewer?.viewerKind === "teacher" ? "" : (viewer?.className ?? ""),
    gradeLabel: gradeLabelFromClassName(viewer?.className),
    schoolName: viewer?.viewerKind === "teacher" ? "" : (viewer?.schoolName ?? ""),
    homeroomTeacher: "",
    averageScore: 0,
    completedAssignments: 0,
    totalAssignments: 0,
    motivationPoints: 0,
    weeklyGoalProgress: 0,
  };
}

function normalizeTenantId(tenantId: string) {
  return tenantId.trim() || getDefaultTenantId();
}

function normalizeAccountId(accountId: string | null | undefined) {
  return accountId?.trim() || "anonymous";
}

export const STUDENT_DASHBOARD_HEAD_START = "student-dashboard";

export const studentDashboardQueryKeys = {
  root: ["student-dashboard"] as const,
  workspace: ({ accountId, tenantId }: StudentDashboardQueryScope) => [
    ...studentDashboardQueryKeys.root,
    normalizeTenantId(tenantId),
    normalizeAccountId(accountId),
  ] as const,
};

export function studentDashboardQueryOptions(scope: StudentDashboardQueryScope) {
  const tenantId = normalizeTenantId(scope.tenantId);
  return {
    gcTime: QUERY_POLICIES.offlineCore.gcTime,
    queryFn: ({ signal }: { signal: AbortSignal }) => {
      // Only the first page under the default tenant is ever started early (student-home-prefetch).
      const firstPage = (scope.assignmentLimit ?? STUDENT_ASSIGNMENT_PAGE_SIZE) === STUDENT_ASSIGNMENT_PAGE_SIZE && tenantId === getDefaultTenantId();
      const early = firstPage ? takeEarly<StudentDashboardApiData>(STUDENT_DASHBOARD_HEAD_START, scope.accountId?.trim()) : undefined;
      return early ?? loadStudentDashboardData({ assignmentLimit: scope.assignmentLimit, signal, tenantId });
    },
    meta: persistedQueryMeta(tenantId, normalizeAccountId(scope.accountId)),
    queryKey: (scope.assignmentLimit ?? 0) > STUDENT_ASSIGNMENT_PAGE_SIZE
      ? [...studentDashboardQueryKeys.workspace(scope), scope.assignmentLimit]
      : studentDashboardQueryKeys.workspace(scope),
    // A teacher can assign while this tab is open: refetch when the student comes back to it, and treat data as fresh for 30s only.
    refetchOnWindowFocus: true,
    staleTime: STUDENT_DASHBOARD_STALE_MS,
  };
}
