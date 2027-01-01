import { loadStudentDashboardData } from "@/features/elearning/student-dashboard/api/student-dashboard-api";
import { STUDENT_ASSIGNMENT_PAGE_SIZE, STUDENT_DASHBOARD_HEAD_START, studentDashboardQueryOptions } from "@/features/elearning/student-dashboard/api/student-dashboard-query";
import { loadMyPet, MY_PET_HEAD_START } from "@/features/elearning/student-pet/api/student-pet-api";
import { loadMyWallet, MY_WALLET_HEAD_START } from "@/features/elearning/student-pet/api/student-wallet-api";
import { loadMyRank, MY_RANK_HEAD_START } from "@/features/elearning/student-tier/api/student-tier-api";
import { hasApiBase } from "@/lib/api-client";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { appQueryClient } from "@/lib/query-client";
import { startEarly } from "@/lib/query-head-start";
import { runtimeFixturesEnabled } from "@/lib/runtime-fixtures";
import { readStoredAuthSession } from "@/platform/auth/api/auth-token-storage";
import { getCurrentElearningViewerSession } from "@/platform/auth/api/elearning-viewer-session";
import { isStudentPreviewSession } from "@/platform/auth/permissions/workspace-capability-projection";

/**
 * Sends the student home's first requests as soon as the destination is known (the sign-in answer, the route on a
 * reload), while the page code is still downloading and starting. The page's loaders take these same requests, so
 * nothing is sent twice.
 * Only for a cold page: once the cache knows the dashboard (a tab change, coming back from a game) the page asks
 * for nothing at mount, and requests sent here would be thrown away.
 */
export function startStudentHomeRequests() {
  const accountId = getCurrentElearningViewerSession()?.id;
  if (!accountId || !hasApiBase() || runtimeFixturesEnabled()) return;
  // Staff opening "Xem như học sinh" first pick a class: under their own sign-in the server refuses these three.
  const session = readStoredAuthSession();
  if (session && isStudentPreviewSession(session)) return;
  if (appQueryClient.getQueryState(dashboardKey(accountId))) return;

  void startEarly(STUDENT_DASHBOARD_HEAD_START, accountId, () => loadStudentDashboardData({ assignmentLimit: STUDENT_ASSIGNMENT_PAGE_SIZE, tenantId: getDefaultTenantId() }));
  void startEarly(MY_RANK_HEAD_START, accountId, () => loadMyRank());
  void startEarly(MY_PET_HEAD_START, accountId, () => loadMyPet()).then(
    // The page asks for the wallet only once there is a PET.
    (pet) => { if (pet) void startEarly(MY_WALLET_HEAD_START, accountId, () => loadMyWallet()); },
    () => undefined,
  );
}

const dashboardKey = (accountId: string) => studentDashboardQueryOptions({ accountId, tenantId: getDefaultTenantId() }).queryKey;

