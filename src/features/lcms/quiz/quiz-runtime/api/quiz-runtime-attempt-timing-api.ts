import type { QuizRuntimePortal } from "@/domain/quiz/quiz-runtime-types";
import type { ServerTiming } from "@/features/lcms/quiz/player/server-timing";
import { apiRequest } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import { encodeApiPathSegment, type ContractPath } from "@/lib/api/contract-types";

export type AttemptTiming = ServerTiming & { status: string };

/** Read only: unlike a start request it can never close or open an attempt. */
export function getAttemptTiming(attemptId: string, portal: QuizRuntimePortal): Promise<AttemptTiming> {
  // Built here, not in the registry: that one ships in the app shell, which is at its size budget.
  const path = `${API_ENDPOINTS.lms.attempts}/${encodeApiPathSegment(attemptId)}/timing` as ContractPath;
  return apiRequest<AttemptTiming>(path, { portal, retryOnRateLimit: false, timeoutMs: 3000 });
}
