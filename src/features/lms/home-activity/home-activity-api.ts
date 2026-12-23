import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { apiRequest } from "@/lib/api-client";
import { ApiClientError } from "@/lib/api-client/errors";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { useRealtimeTopic } from "@/lib/realtime/use-realtime-topic";

import { applyActivityDelta, type HomeActivity, type HomeActivityDelta } from "./home-activity-model";

const ALL_SCHOOLS = "all";
const TOPIC = "activity:home";
/** No socket: read again every minute. With the socket, today is patched by its frames and this is only a safety net. */
const POLL_MS = 60_000;
const LIVE_RESYNC_MS = 5 * 60_000;

export const homeActivityKeys = {
  all: ["lms", "home-activity"] as const,
  school: (schoolId?: string | null) => ["lms", "home-activity", schoolId || ALL_SCHOOLS] as const,
};

/** The backend may be older than this page (no endpoint yet) or the account may lack the permission: no charts, no error. */
const isUnavailable = (error: unknown) => error instanceof ApiClientError && (error.status === 404 || error.status === 403);

/**
 * The home page charts in one request: 90 days, today by hour, 7 days per school. `data` is `null` when the backend has
 * no such endpoint; the page then hides its charts. Past days never change, so the data stays fresh for long; today is
 * kept current by {@link useHomeActivityRealtime} (pass its result as `live`) or, without a socket, by polling.
 */
export function useHomeActivity(schoolId: string | null, live: boolean, enabled = true) {
  return useQuery({
    queryKey: homeActivityKeys.school(schoolId),
    queryFn: async ({ signal }): Promise<HomeActivity | null> => {
      try {
        return await apiRequest<HomeActivity>(API_ENDPOINTS.lms.homeActivity(schoolId), { signal });
      } catch (error) {
        if (isUnavailable(error)) return null;
        throw error;
      }
    },
    enabled,
    staleTime: QUERY_POLICIES.reference.staleTime,
    gcTime: QUERY_POLICIES.reference.gcTime,
    // Stop asking a backend that has no endpoint.
    refetchInterval: (query) => (query.state.data === null ? false : live ? LIVE_RESYNC_MS : POLL_MS),
    refetchOnWindowFocus: false,
  });
}

/**
 * Follows `activity:home` and adds each frame to the cached all-schools data; a school-filtered copy is read again when
 * the frame touches its school. Mount once per page. Returns true while the socket is open.
 */
export function useHomeActivityRealtime(enabled: boolean): boolean {
  const queryClient = useQueryClient();
  const { status } = useRealtimeTopic(enabled ? TOPIC : null, ({ type, data }) => {
    if (type !== "delta") return;
    const delta = data as HomeActivityDelta;
    for (const [queryKey, cached] of queryClient.getQueriesData<HomeActivity | null>({ queryKey: homeActivityKeys.all })) {
      if (!cached) continue;
      const school = queryKey[2];
      // A new day has started since the read: the series must shift, so read again.
      if (cached.today !== delta.date) void queryClient.invalidateQueries({ queryKey });
      else if (school === ALL_SCHOOLS) queryClient.setQueryData(queryKey, applyActivityDelta(cached, delta));
      else if (typeof school === "string" && (delta.schools[school] || delta.scoredCount > 0)) void queryClient.invalidateQueries({ queryKey });
    }
  });
  const live = status === "open";
  // Frames sent while the socket was down are gone: read again once it is back.
  const wasDown = useRef(false);
  useEffect(() => {
    if (!enabled) return;
    if (status === "reconnecting" || status === "failed") wasDown.current = true;
    else if (live && wasDown.current) {
      wasDown.current = false;
      void queryClient.invalidateQueries({ queryKey: homeActivityKeys.all });
    }
  }, [enabled, live, queryClient, status]);
  return live;
}
