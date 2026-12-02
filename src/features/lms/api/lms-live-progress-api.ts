import { useQuery } from "@tanstack/react-query";

import { apiRequest } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import type { components } from "@/lib/api/generated/erg-openapi";

type Schemas = components["schemas"];
export type LiveProgressQuestions = Schemas["LiveProgressQuestions"];
export type LiveQuestionDigest = Schemas["QuestionDigest"];
export type LiveStudentAnswers = Schemas["StudentAnswers"];
export type LiveStudentActivity = Schemas["StudentActivity"];
export type LiveActivityEntry = Schemas["AttemptActivityEntry"];

export const liveProgressKeys = {
  questions: (assignmentId: string) => ["lms", "live-progress", assignmentId, "questions"] as const,
  student: (assignmentId: string, studentId: string) => ["lms", "live-progress", assignmentId, "student", studentId] as const,
};

/**
 * Questions with answer keys (teacher only) and every student's latest answers. Never persisted (no `persist` meta):
 * answer keys stay out of IndexedDB. The live marks colour the chips at once; the answers behind them follow every
 * 20 s (one payload for the class, not one per save).
 */
export function useLiveProgressQuestions(assignmentId: string | null) {
  return useQuery({
    queryKey: liveProgressKeys.questions(assignmentId ?? ""),
    queryFn: ({ signal }) => apiRequest<LiveProgressQuestions>(API_ENDPOINTS.lms.assignmentProgressQuestions(assignmentId ?? ""), { signal }),
    enabled: Boolean(assignmentId),
    refetchInterval: 20_000,
    staleTime: 15_000,
    refetchOnWindowFocus: false,
  });
}

/** One student's latest attempt with its activity log; refetched while the drawer is open. */
export function useLiveStudentActivity(assignmentId: string | null, studentId: string | null) {
  return useQuery({
    queryKey: liveProgressKeys.student(assignmentId ?? "", studentId ?? ""),
    queryFn: ({ signal }) =>
      apiRequest<LiveStudentActivity>(API_ENDPOINTS.lms.assignmentProgressStudent(assignmentId ?? "", studentId ?? ""), { signal }),
    enabled: Boolean(assignmentId && studentId),
    refetchInterval: 20_000,
    refetchOnWindowFocus: false,
    retry: false,
  });
}
