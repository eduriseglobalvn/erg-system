import { queryOptions } from "@tanstack/react-query";

import type { LcmsTrainingMonitorQuery } from "@/lib/api/generated/graphql";
import { getDefaultTenantId, graphQlRequest } from "@/lib/graphql-client";
import { getCurrentAccountId } from "@/platform/auth/api/auth-storage";

import MonitorDocument from "./training-monitor.graphql?raw";

export type TrainingMonitor = LcmsTrainingMonitorQuery["lms"]["trainingMonitor"];
export type MonitorUnit = TrainingMonitor["units"][number];
export type MonitorWeek = MonitorUnit["weeks"][number];
export type MonitorTopicCount = MonitorUnit["topics"][number];
export type MonitorStudent = TrainingMonitor["students"][number];

/** Always the longest window: the screen cuts 4 or 8 weeks out of it, so switching needs no new request. */
export const MONITOR_WEEKS = 12;
// The server keeps an answer for two minutes; asking sooner returns the same figures.
const STALE_MS = 2 * 60_000;

/** One unit per school, or one per class of `schoolId`. */
export function trainingMonitorQuery(schoolId: string | null) {
  const tenantId = getDefaultTenantId();
  return queryOptions({
    queryKey: ["lcms", "training-monitor", tenantId, getCurrentAccountId("lcms"), schoolId],
    queryFn: async ({ signal }) => {
      const data = await graphQlRequest<LcmsTrainingMonitorQuery, Record<string, unknown>>({
        operationName: "LcmsTrainingMonitor",
        portal: "lcms",
        query: MonitorDocument,
        signal,
        tenantId,
        variables: { schoolId, weeks: MONITOR_WEEKS },
      });
      return data.lms.trainingMonitor;
    },
    staleTime: STALE_MS,
  });
}
