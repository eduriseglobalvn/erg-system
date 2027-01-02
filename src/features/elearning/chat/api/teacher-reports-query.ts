import { useQuery } from "@tanstack/react-query";

import { ApiClientError } from "@/lib/api-client/errors";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { getAuthScope } from "@/platform/auth/api/auth-storage";

import { chatKeys, loadReports } from "./chat-api";

// shortcut: nothing pushes new reports; poll until a topic exists.
const POLL_MS = 30_000;

/** Only the server's own refusal: HTTP 200 with the code in the error list. A transport 403 (proxy, tenant) is a failure. */
function isForbidden(error: unknown) {
  const details = error instanceof ApiClientError ? error.details : null;
  return Array.isArray(details) && details.some((item) => (item as { extensions?: { code?: unknown } })?.extensions?.code === "FORBIDDEN");
}

/**
 * The open reports a homeroom teacher may read, for the menu badge and the screen. `null` means the server refused:
 * not a homeroom teacher. That answer is final for the session, silent, and never asked again.
 */
export function useTeacherReports(enabled: boolean, poll = true) {
  return useQuery({
    enabled,
    queryKey: [...chatKeys.reports, "teacher", getAuthScope().accountId],
    queryFn: async ({ signal }) => {
      try {
        return await loadReports("lms", true, signal);
      } catch (error) {
        if (isForbidden(error)) return null;
        throw error;
      }
    },
    meta: { silent: true },
    gcTime: Infinity,
    staleTime: (query) => (query.state.data === null ? Infinity : QUERY_POLICIES.transactional.staleTime),
    // Each observer has its own timer: only the menu badge polls, the screen reads the same cache.
    refetchInterval: (query) => (!poll || query.state.data === null ? false : POLL_MS),
    refetchOnReconnect: (query) => query.state.data !== null,
  });
}
