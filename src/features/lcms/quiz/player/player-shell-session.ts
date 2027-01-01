import { withServerTiming } from "@/features/lcms/quiz/player/server-timing";
import type { PlayerLoadState } from "@/components/quiz/player-shell-runtime-model";
import {
  buildAttemptFromLatestSubmitted,
  createRuntimeKey,
  getLatestSubmittedAttempt,
  prepareQuizPackageForAttempt,
  withSubmittedAnswerKey,
  hasServerResults,
  type LocalQuizAttemptScope,
  localQuizAttemptStore,
  saveApprovedOfflineQuizSnapshot,
  startAttempt,
} from "@/features/lcms/quiz/quiz-runtime";
import { formatDateViHcm } from "@/domain/formatters/format-date";
import { ApiClientError } from "@/lib/api-client/errors";
import { studentErrorText } from "@/lib/api-client/student-error-text";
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

/** The hand-in the server holds, as the screen that shows it. Null when there is none or it cannot be read. */
export async function loadHandedIn(
  assignmentId: string,
  quizPackage: QuizPackage,
  portal: QuizRuntimePortal,
  scope?: LocalQuizAttemptScope,
): Promise<Extract<PlayerLoadState, { status: "ready" }> | null> {
  const submission = await getLatestSubmittedAttempt(assignmentId, portal).catch(() => null);
  if (!submission) return null;
  // In memory only, like the review session: the key of a finished test never reaches the cached package.
  const reviewPackage = withSubmittedAnswerKey(prepareQuizPackageForAttempt(quizPackage, submission.attemptId), submission);
  const attempt = buildAttemptFromLatestSubmitted(reviewPackage, submission);
  if (!attempt) return null;
  const session = createReviewSession(assignmentId, reviewPackage, submission, attempt, scope);
  return { status: "ready", attempt, quizPackage: reviewPackage, restored: false, session };
}

/** The server answers 409 when the assignment has no attempts left ("Làm lại" after the last one); other errors keep their own message. */
export const isAttemptsExhaustedError = (error: unknown) => error instanceof ApiClientError && error.status === 409;

export function startAttemptErrorMessage(error: unknown) {
  if (isAttemptsExhaustedError(error)) return "Bài này đã hết lượt làm, không thể làm lại. Hãy hỏi giáo viên nếu bạn cần thêm lượt.";
  // The server answers in English (AttemptDeadlinePolicy.ensureOpen and others); the student must read why in Vietnamese.
  return studentErrorText(error, "Không thể bắt đầu lượt làm. Vui lòng thử lại.");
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

/** Server attempts this page opened or resumed itself: they need no second look. */
const confirmedAttemptIds = new Set<string>();

/** No answer from the server (offline, timeout, gateway): the stored attempt is all there is to go on. */
const serverUnreachable = (error: unknown) =>
  !(error instanceof ApiClientError) || error.status === 0 || error.status === 408 || error.status >= 500;

export async function ensureServerAttempt(
  session: Awaited<ReturnType<typeof createFreshLocalSession>>,
  quizPackage: QuizPackage,
  portal: QuizRuntimePortal,
) {
  // An attempt kept on the device from an earlier visit may have been handed in or collected since. The server then
  // refuses every save and answers the hand-in with the old result, so the student's new work is lost without a word.
  // Ask once per page: an open attempt resumes under the same id, a closed one gives a new attempt (or says why not).
  const stored = session.serverStarted && session.status === "in_progress" && !confirmedAttemptIds.has(session.attemptId);
  if (session.serverStarted && !stored) {
    return session;
  }

  // Self-practice has no assignment: the session key is the quiz id (or quiz id + part), which the server must not see.
  const practicePart = selfPracticePartOf(session.assignmentId, quizPackage.quizId);
  const startKey = stored ? createRuntimeKey("start") : session.startIdempotencyKey ?? createRuntimeKey("start");
  let startedAttempt: Awaited<ReturnType<typeof startAttempt>>;
  try {
    startedAttempt = await startAttempt({
      assignmentId: practicePart === undefined ? session.assignmentId : undefined,
      part: practicePart || undefined,
      // A stored attempt asks under a new key: its old key would only return the same attempt again, open or not.
      idempotencyKey: startKey,
      localAttemptId: session.attemptId,
      packageHash: quizPackage.contentHash,
      packageId: quizPackage.id,
      portal,
      quizId: quizPackage.quizId,
    });
  } catch (error) {
    if (stored && serverUnreachable(error)) return session;
    throw error;
  }
  confirmedAttemptIds.add(startedAttempt.attemptId);
  if (stored && startedAttempt.attemptId === session.attemptId) {
    // The teacher may have changed the time since the device stored it (#697); without a socket nothing else says so.
    // deadlineAt and currentDurationMinutes are current; the server's durationMinutes stays the value at start.
    const policy = startedAttempt.policySnapshot;
    if (!policy) return session;
    const current = withServerTiming(session, policy);
    await localQuizAttemptStore.saveSession(current);
    return current;
  }

  // A stored attempt that the server replaced: the answers on the device move to the new attempt under new keys.
  const base = stored
    ? {
      ...session,
      // The old attempt's clock and its recorded events (tab switches, checked answers) do not belong to the new one.
      clientEvents: [],
      deadlineAt: undefined,
      durationMinutes: undefined,
      laterDurationMinutes: undefined,
      startIdempotencyKey: startKey,
      submitIdempotencyKey: createRuntimeKey("submit"),
    }
    : session;
  const nextSession = await localQuizAttemptStore.markServerStarted(base, startedAttempt);
  // Missing offlineAllowed is intentionally a no-op. The learner endpoint currently
  // does not publish this capability, so the client must never infer it from a quiz id.
  await saveApprovedOfflineQuizSnapshot({
    session: nextSession,
    quizPackage,
    policy: startedAttempt.policySnapshot,
  });
  return nextSession;
}
