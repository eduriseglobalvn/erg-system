import { studentDashboardQueryOptions } from "@/features/elearning/student-dashboard/api/student-dashboard-query";
import { studentDiscussionFeedQueryOptions } from "@/features/elearning/student-dashboard/api/student-engagement-query";
import { loadMyRank, studentRankKeys } from "@/features/elearning/student-tier/api/student-tier-api";
import { importantFeedQueryOptions } from "@/features/notifications/api/important-feed-query";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { appQueryClient } from "@/lib/query-client";
import { getCurrentElearningViewerSession } from "@/platform/auth/api/elearning-viewer-session";

/**
 * Asks for what the student page shows first while its code is still downloading: the requests used to start only after
 * the last chunk had arrived. Keys and options are the page's own, so it finds these answers instead of asking again.
 */
export function prefetchStudentHome() {
  // Requested only when text uses them, the bold weights arrived after the page and re-wrapped its rows (CLS 0.2 on Thảo luận).
  for (const weight of [500, 600]) void document.fonts?.load(`${weight} 14px "Be Vietnam Pro"`, "aệ").catch(() => undefined);
  const account = getCurrentElearningViewerSession();
  // A teacher's preview first picks a class: nothing to ask for yet.
  if (!account?.id || account.viewerKind !== "student") return;
  const accountId = account.id;
  const scope = { accountId, tenantId: getDefaultTenantId() };
  void appQueryClient.prefetchQuery(studentDashboardQueryOptions(scope));
  void appQueryClient.prefetchQuery({ queryKey: studentRankKeys.mine(accountId), queryFn: ({ signal }) => loadMyRank(signal), retry: false });
  void appQueryClient.prefetchQuery(importantFeedQueryOptions("elearning"));
  void appQueryClient.prefetchQuery(studentDiscussionFeedQueryOptions(scope));
}
