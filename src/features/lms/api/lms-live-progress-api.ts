import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { LiveRows } from "@/features/lms/components/assignment-progress-live";
import { lmsAssignmentReadQueryKeys } from "@/features/lms/api/lms-assignment-command-query";
import { apiRequest } from "@/lib/api-client";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { quizReportQueryKeys } from "@/lib/quiz-report-query-keys";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import type { components } from "@/lib/api/generated/erg-openapi";

type Schemas = components["schemas"];
export type LiveProgressQuestions = Schemas["LiveProgressQuestions"];
export type LiveQuestionDigest = Schemas["QuestionDigest"];
export type LiveStudentAnswers = Schemas["StudentAnswers"];
export type LiveStudentActivity = Schemas["StudentActivity"];
export type LiveActivityEntry = Schemas["AttemptActivityEntry"];
export type ReminderResponse = Schemas["ReminderResponse"];
export type RetakeGrant = Schemas["RetakeGrant"];

export const liveProgressKeys = {
  all: (assignmentId: string) => ["lms", "live-progress", assignmentId] as const,
  questions: (assignmentId: string) => ["lms", "live-progress", assignmentId, "questions"] as const,
  student: (assignmentId: string, studentId: string, attemptId?: string | null) =>
    ["lms", "live-progress", assignmentId, "student", studentId, attemptId ?? "latest"] as const,
  reminders: (assignmentId: string) => ["lms", "live-progress", assignmentId, "reminders"] as const,
};

/**
 * Questions with answer keys (teacher only) and every student's latest answers. Never persisted (no `persist` meta):
 * answer keys stay out of IndexedDB. The live marks colour the chips at once; the answers behind them are fetched
 * again when the live topic says they changed (useInvalidateOnLiveAnswers), not on a timer.
 */
export function useLiveProgressQuestions(assignmentId: string | null) {
  return useQuery({
    queryKey: liveProgressKeys.questions(assignmentId ?? ""),
    queryFn: ({ signal }) => apiRequest<LiveProgressQuestions>(API_ENDPOINTS.lms.assignmentProgressQuestions(assignmentId ?? ""), { signal }),
    enabled: Boolean(assignmentId),
    staleTime: 15_000,
    refetchOnWindowFocus: false,
  });
}

/** Pause after the last live change before anything is fetched again: a class handing in at once is one fetch. */
export const LIVE_ANSWERS_DEBOUNCE_MS = 3_000;

const signatureOf = (rows: LiveRows, part: (row: LiveRows[string]) => string | null) =>
  Object.values(rows).map(part).filter(Boolean).sort().join("|");

/** What in a live row means the stored answers changed: marks and status, not presence. */
export const liveAnswersSignature = (rows: LiveRows) =>
  signatureOf(rows, (row) => `${row.studentId}:${row.status ?? ""}:${row.marks ?? ""}:${row.answered ?? ""}`);

/** The attempts that ended (handed in, graded): the only live change that moves the scores and the report. */
export const liveHandInsSignature = (rows: LiveRows) =>
  signatureOf(rows, (row) => (row.status && row.status !== "in_progress" ? `${row.studentId}:${row.attemptId ?? ""}:${row.status}` : null));

/** Runs `reload` once the signature has been quiet for a while; a hidden tab waits until it is in front again. */
function useReloadAfterChange(signature: string, reload: () => void) {
  const reloadRef = useRef(reload);
  useEffect(() => { reloadRef.current = reload; });
  useEffect(() => {
    if (!signature) return;
    const run = () => {
      if (document.visibilityState === "hidden") return;
      document.removeEventListener("visibilitychange", run);
      reloadRef.current();
    };
    const timer = setTimeout(() => {
      document.addEventListener("visibilitychange", run);
      run();
    }, LIVE_ANSWERS_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", run);
    };
  }, [signature]);
}

/**
 * Reloads after live changes. An answer reloads the answer reads only, and only where they are on screen
 * (`answersOpen`, else they are stale for the next use); a hand-in also reloads the roster and the report.
 */
export function useInvalidateOnLiveAnswers(assignmentId: string | null, rows: LiveRows, answersOpen = true) {
  const client = useQueryClient();
  useReloadAfterChange(assignmentId ? liveAnswersSignature(rows) : "", () => {
    const refetchType = answersOpen ? "active" : "none";
    void client.invalidateQueries({ queryKey: liveProgressKeys.questions(assignmentId ?? ""), refetchType });
    void client.invalidateQueries({ queryKey: [...liveProgressKeys.all(assignmentId ?? ""), "student"], refetchType });
  });
  useReloadAfterChange(assignmentId ? liveHandInsSignature(rows) : "", () => {
    // Prefix match: any tenant.
    void client.invalidateQueries({ queryKey: lmsAssignmentReadQueryKeys.assignmentProgress(assignmentId ?? "") });
    void client.invalidateQueries({ queryKey: quizReportQueryKeys.assignmentReport(assignmentId ?? "", getDefaultTenantId()) });
  });
}

/**
 * One student's attempt with its activity log: the latest, or `attemptId` from the attempt log (Luyện tập).
 * Kept fresh by useInvalidateOnLiveAnswers, not by a timer.
 */
export function useLiveStudentActivity(assignmentId: string | null, studentId: string | null, attemptId?: string | null) {
  return useQuery({
    queryKey: liveProgressKeys.student(assignmentId ?? "", studentId ?? "", attemptId),
    queryFn: ({ signal }) =>
      apiRequest<LiveStudentActivity>(attemptId
        ? API_ENDPOINTS.lms.assignmentProgressStudentAttempt(assignmentId ?? "", studentId ?? "", attemptId)
        : API_ENDPOINTS.lms.assignmentProgressStudent(assignmentId ?? "", studentId ?? ""), { signal }),
    enabled: Boolean(assignmentId && studentId),
    refetchOnWindowFocus: false,
    retry: false,
  });
}

/** When each student was last reminded (ISO), for "Đã nhắc lúc HH:mm". */
export function useLiveReminders(assignmentId: string | null) {
  return useQuery({
    queryKey: liveProgressKeys.reminders(assignmentId ?? ""),
    queryFn: ({ signal }) =>
      apiRequest<Schemas["Reminders"]>(API_ENDPOINTS.lms.assignmentProgressReminders(assignmentId ?? ""), { signal }),
    enabled: Boolean(assignmentId),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}

/** Sends the reminder (in-app + push) to students who have not handed in; the server skips the rest and rate-limits. */
export function useSendReminders(assignmentId: string | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (studentIds: string[]) =>
      apiRequest<ReminderResponse>(API_ENDPOINTS.lms.assignmentProgressReminders(assignmentId ?? ""), {
        body: JSON.stringify({ studentIds }),
        method: "POST",
        portal: "lms",
      }),
    onSuccess: () => client.invalidateQueries({ queryKey: liveProgressKeys.reminders(assignmentId ?? "") }),
  });
}

/** Kiểm tra only: one more attempt for a student who used theirs; the latest hand-in then counts. */
export function useGrantRetake(assignmentId: string | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (studentId: string) =>
      apiRequest<RetakeGrant>(API_ENDPOINTS.lms.assignmentProgressRetake(assignmentId ?? "", studentId), { method: "POST", portal: "lms" }),
    onSuccess: () => client.invalidateQueries({ queryKey: liveProgressKeys.all(assignmentId ?? "") }),
  });
}
