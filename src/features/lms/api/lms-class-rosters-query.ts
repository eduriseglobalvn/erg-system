import { useQuery } from "@tanstack/react-query";

import { loadLmsClassRosters } from "@/features/lms/api/lms-class-rosters-api";
import type { LmsClassRoster } from "@/features/lms/api/lms-classroom-api";
import { lmsAssignmentReadQueryKeys, lmsReadPersistMeta } from "@/features/lms/api/lms-assignment-command-query";
import { QUERY_POLICIES } from "@/lib/query-policy";

const byClassId = (rosters: LmsClassRoster[]) => new Map(rosters.map((roster) => [roster.classInfo.id, roster]));

/**
 * The students of several classes, by class id. One request for all of them: never open one class workspace per class,
 * that is what took every database connection on 29/12 (erg-system#642). Scores and newest attempts always come along:
 * each list fed by this shows "Bài hiện tại" or the last attempt, and without them everyone reads as "Chưa làm bài nào".
 */
export function useLmsClassRosters(classIds: string[], { enabled }: { enabled: boolean }) {
  return useQuery({
    enabled: enabled && classIds.length > 0,
    gcTime: QUERY_POLICIES.offlineCore.gcTime,
    meta: lmsReadPersistMeta(),
    queryFn: ({ signal }) => loadLmsClassRosters(classIds, true, signal),
    queryKey: lmsAssignmentReadQueryKeys.classRosters(classIds, true),
    refetchOnWindowFocus: false,
    select: byClassId,
    staleTime: QUERY_POLICIES.transactional.staleTime,
  });
}
