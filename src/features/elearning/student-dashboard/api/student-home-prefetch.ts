import { loadStudentDashboardData } from "@/features/elearning/student-dashboard/api/student-dashboard-api";
import { STUDENT_ASSIGNMENT_PAGE_SIZE, STUDENT_DASHBOARD_HEAD_START } from "@/features/elearning/student-dashboard/api/student-dashboard-query";
import { loadMyPet, MY_PET_HEAD_START } from "@/features/elearning/student-pet/api/student-pet-api";
import { loadMyWallet, MY_WALLET_HEAD_START } from "@/features/elearning/student-pet/api/student-wallet-api";
import { loadMyRank, MY_RANK_HEAD_START } from "@/features/elearning/student-tier/api/student-tier-api";
import { hasApiBase } from "@/lib/api-client";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { startEarly } from "@/lib/query-head-start";
import { runtimeFixturesEnabled } from "@/lib/runtime-fixtures";
import { getCurrentElearningViewerSession } from "@/platform/auth/api/elearning-viewer-session";

/**
 * Sends the student home's first requests as soon as the route is known, while the page code is still downloading and
 * starting (sign-in, reload). The page's loaders take these same requests, so nothing is sent twice. Measured on a
 * phone four times slower than a laptop: the page mounts about a second after the route is known, and that second
 * used to pass before the first request left.
 */
export function startStudentHomeRequests() {
  const accountId = getCurrentElearningViewerSession()?.id;
  if (!accountId || !hasApiBase() || runtimeFixturesEnabled()) return;

  void startEarly(STUDENT_DASHBOARD_HEAD_START, accountId, () => loadStudentDashboardData({ assignmentLimit: STUDENT_ASSIGNMENT_PAGE_SIZE, tenantId: getDefaultTenantId() }));
  void startEarly(MY_RANK_HEAD_START, accountId, () => loadMyRank());
  void startEarly(MY_PET_HEAD_START, accountId, () => loadMyPet()).then(
    // The page asks for the wallet only once there is a PET.
    (pet) => { if (pet) void startEarly(MY_WALLET_HEAD_START, accountId, () => loadMyWallet()); },
    () => undefined,
  );
}
