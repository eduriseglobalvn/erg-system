import { onStudentScreen, studentErrorText } from "@/lib/api-client/student-error-text";
import { MutationCache, QueryCache, QueryClient, type Query } from "@tanstack/react-query";
import { toast } from "sonner";

import { FORBIDDEN_MESSAGE, isForbiddenError, rateLimitMessage, SESSION_REFRESH_REQUESTED_EVENT } from "@/lib/api-client/errors";
import { QUERY_POLICIES, shouldRetryQuery } from "@/lib/query-policy";

// One toast however many requests hit the rate limit at once.
const RATE_LIMIT_TOAST_ID = "rate-limited";
const FORBIDDEN_TOAST_ID = "forbidden";
const NETWORK_TOAST_ID = "network";
const NETWORK_MESSAGE = "Mạng yếu hoặc mất kết nối, thao tác chưa gửi được. Vui lòng thử lại.";

// Failures nobody handled must not vanish: mutations without their own onError
// (and not flagged meta.silent) surface a toast instead of an unhandled rejection.
export function reportUnhandledMutationError(error: unknown, options: { onError?: unknown; meta?: Record<string, unknown> }) {
  const forbidden = isForbiddenError(error);
  // A 403 usually means the role changed under us: pull fresh permissions whoever handles the error.
  if (forbidden && typeof window !== "undefined") window.dispatchEvent(new Event(SESSION_REFRESH_REQUESTED_EVENT));
  if (options.onError || options.meta?.silent) return;
  if (forbidden) return void toast.error(FORBIDDEN_MESSAGE, { id: FORBIDDEN_TOAST_ID });
  const busy = rateLimitMessage(error);
  if (busy) return void toast.error(busy, { id: RATE_LIMIT_TOAST_ID });
  // transport.ts keeps the browser's own text ("Failed to fetch", "Load failed") as the message; never show it.
  const code = (error as { code?: unknown } | null)?.code;
  if (code === "NETWORK_ERROR" || code === "REQUEST_TIMEOUT") return void toast.error(NETWORK_MESSAGE, { id: NETWORK_TOAST_ID });
  const fallback = "Thao tác không thành công. Vui lòng thử lại.";
  // A student never reads English, also not from an error that client code threw.
  toast.error(onStudentScreen() ? studentErrorText(error, fallback) : error instanceof Error && error.message ? error.message : fallback);
}

// A failed first load is shown by the page itself; a toast is only for failures the page
// cannot show: a background refetch over data already on screen, or meta.toastOnError.
// Toast id = queryHash, so repeated failures of one query replace instead of stacking.
export function reportQueryError(error: unknown, query: Pick<Query<unknown, unknown>, "queryHash" | "meta" | "state">) {
  if (query.meta?.silent) return;
  const busy = rateLimitMessage(error);
  if (busy) return void toast.error(busy, { id: RATE_LIMIT_TOAST_ID });
  if ((error as { status?: number } | null)?.status === 401) return; // auth refresh owns 401
  if (query.state.data === undefined && !query.meta?.toastOnError) return;
  toast.error("Không thể cập nhật dữ liệu. Vui lòng thử lại sau.", { id: `query-error:${query.queryHash}` });
}

export const appQueryClient = new QueryClient({
  queryCache: new QueryCache({ onError: reportQueryError }),
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => reportUnhandledMutationError(error, mutation.options),
  }),
  defaultOptions: {
    queries: {
      staleTime: QUERY_POLICIES.transactional.staleTime,
      gcTime: QUERY_POLICIES.transactional.gcTime,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      retry: shouldRetryQuery,
    },
  },
});
