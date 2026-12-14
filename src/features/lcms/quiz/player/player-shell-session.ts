import {
  createRuntimeKey,
  hasServerResults,
  type LocalQuizAttemptScope,
  localQuizAttemptStore,
  saveApprovedOfflineQuizSnapshot,
  startAttempt,
} from "@/features/lcms/quiz/quiz-runtime";
import { formatDateViHcm } from "@/domain/formatters/format-date";
import { ApiClientError } from "@/lib/api-client/errors";
import type { LatestSubmittedAttempt, LocalQuizAttemptSession, QuizRuntimePortal } from "@/domain/quiz/quiz-runtime-types";
import type { Attempt, QuizPackage } from "@/domain/quiz/types";

export async function createFreshLocalSession(
  assignmentId: string,
  quizPackage: QuizPackage,
  scope?: LocalQuizAttemptScope,
  persist = true,
) {
  const localAttemptId = createRuntimeKey("attempt");
  const startKey = createRuntimeKey("start");
  const submitKey = createRuntimeKey("submit");

  return localQuizAttemptStore.createSession({
    accountId: scope?.accountId,
    assignmentId,
    attemptId: localAttemptId,
    packageHash: quizPackage.contentHash,
    persist,
    portal: scope?.portal,
    quizId: quizPackage.quizId,
    quizVersion: quizPackage.quizVersion,
    shuffleSeed: `${quizPackage.contentHash}:${quizPackage.quizVersion}:${localAttemptId}`,
    startIdempotencyKey: startKey,
    submitIdempotencyKey: submitKey,
    tenantId: scope?.tenantId,
  });
}

/** A submitted session built from the server's attempt. Memory only: never saved, so a later "Làm lại" starts clean. */
export function createReviewSession(
  assignmentId: string,
  quizPackage: QuizPackage,
  submission: LatestSubmittedAttempt,
  attempt: Attempt,
  scope?: LocalQuizAttemptScope,
): LocalQuizAttemptSession {
  const submittedAt = submission.submittedAt ?? submission.startedAt ?? new Date().toISOString();
  return {
    accountId: scope?.accountId ?? undefined,
    assignmentId,
    attemptId: submission.attemptId,
    answers: Object.fromEntries(Object.entries(attempt.answers).map(([questionId, record]) => [questionId, record.input])),
    bookmarkedQuestionIds: [],
    clientEvents: [],
    packageHash: quizPackage.contentHash,
    portal: scope?.portal ?? undefined,
    quizId: quizPackage.quizId,
    quizVersion: quizPackage.quizVersion,
    reviewOnly: true, attemptsExhausted: Boolean(submission.attemptsExhausted),
    // Without a result per question the attempt holds placeholder "wrong" records: the grid must stay neutral (BUG-074).
    serverResults: hasServerResults(quizPackage, submission),
    startedAt: submission.startedAt ?? submittedAt,
    status: "submitted",
    submitIdempotencyKey: "",
    submittedAt,
    tenantId: scope?.tenantId ?? undefined,
    updatedAt: submittedAt,
  };
}

/** The server answers 409 when the assignment has no attempts left ("Làm lại" after the last one); other errors keep their own message. */
export const isAttemptsExhaustedError = (error: unknown) => error instanceof ApiClientError && error.status === 409;

export function startAttemptErrorMessage(error: unknown) {
  if (isAttemptsExhaustedError(error)) return "Bài này đã hết lượt làm, không thể làm lại. Hãy hỏi giáo viên nếu bạn cần thêm lượt.";
  const message = error instanceof Error ? error.message : "";
  // AttemptDeadlinePolicy.ensureOpen answers in English; the student must read why in Vietnamese.
  if (message.includes("assignment has not started")) return "Bài này chưa đến giờ mở. Hãy quay lại khi giáo viên mở bài.";
  if (message.includes("assignment is past due")) return "Bài này đã hết hạn nộp, không thể bắt đầu nữa. Hãy hỏi giáo viên nếu cần làm lại.";
  return message || "Không thể bắt đầu lượt làm. Vui lòng thử lại.";
}

/** Local session key of one self-practice part, so each part keeps its own progress on the device. */
export const selfPracticeSessionKey = (quizId: string, part: number) => `${quizId}#part${part}`;

/** A self-practice part session (practicePart set): always retryable. */
/** Self-practice run: the whole quiz (key = quiz id) or one part ("<quizId>#part<n>"). */
export const isSelfPracticePartKey = (sessionKey: string, quizId: string) => selfPracticePartOf(sessionKey, quizId) !== undefined;

/** A self-practice part handed in on an earlier Vietnam day: start fresh instead of reopening its old result (BUG-106). */
export function isStaleSelfPracticeSession(session: Pick<LocalQuizAttemptSession, "assignmentId" | "quizId" | "status" | "submittedAt" | "updatedAt">, now: Date = new Date()): boolean {
  return isSelfPracticePartKey(session.assignmentId, session.quizId)
    && session.status === "submitted"
    && formatDateViHcm(session.submittedAt ?? session.updatedAt) !== formatDateViHcm(now);
}

/** Self-practice part of a session key: 0 for the whole quiz (key = quiz id), undefined for an assignment. */
export function selfPracticePartOf(sessionKey: string, quizId: string): number | undefined {
  if (sessionKey === quizId) return 0;
  const prefix = `${quizId}#part`;
  return sessionKey.startsWith(prefix) ? Number(sessionKey.slice(prefix.length)) : undefined;
}

export async function ensureServerAttempt(
  session: Awaited<ReturnType<typeof createFreshLocalSession>>,
  quizPackage: QuizPackage,
  portal: QuizRuntimePortal,
) {
  if (session.serverStarted) {
    return session;
  }

  // Self-practice has no assignment: the session key is the quiz id (or quiz id + part), which the server must not see.
  const practicePart = selfPracticePartOf(session.assignmentId, quizPackage.quizId);
  const startedAttempt = await startAttempt({
    assignmentId: practicePart === undefined ? session.assignmentId : undefined,
    part: practicePart || undefined,
    idempotencyKey: session.startIdempotencyKey ?? createRuntimeKey("start"),
    localAttemptId: session.attemptId,
    packageHash: quizPackage.contentHash,
    packageId: quizPackage.id,
    portal,
    quizId: quizPackage.quizId,
  });

  const nextSession = await localQuizAttemptStore.markServerStarted(session, startedAttempt);
  // Missing offlineAllowed is intentionally a no-op. The learner endpoint currently
  // does not publish this capability, so the client must never infer it from a quiz id.
  await saveApprovedOfflineQuizSnapshot({
    session: nextSession,
    quizPackage,
    policy: startedAttempt.policySnapshot,
  });
  return nextSession;
}
