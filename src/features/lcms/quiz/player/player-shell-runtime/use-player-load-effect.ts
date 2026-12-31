import { studentErrorText } from "@/lib/api-client/student-error-text";
import { useEffect, useRef, type Dispatch, type SetStateAction } from "react";

import { createFreshLocalSession, createReviewSession, isStaleSelfPracticeSession } from "@/features/lcms/quiz/player/player-shell-session";
import { restoreCheckedAnswers, type PlayerLoadState, type SubmitDialogMode } from "@/components/quiz/player-shell-runtime-model";
import {
  buildAttemptFromLatestSubmitted,
  createEmptyAttempt,
  getLatestSubmittedAttempt,
  getOfflineQuizSnapshot,
  gradeFinalAttemptLocally,
  localQuizAttemptStore,
  prepareQuizPackageForAttempt,
  type useQuizPackageQuery,
  withSubmittedAnswerKey,
} from "@/features/lcms/quiz/quiz-runtime";
import { canGradeLocally, getAllQuestions } from "@/domain/quiz/quiz";
import type { QuizRuntimePortal } from "@/domain/quiz/quiz-runtime-types";
import type { AnswerPayload, QuizPackage } from "@/domain/quiz/types";

type AttemptScope = { accountId?: string; portal: QuizRuntimePortal; tenantId: string };

export type UsePlayerLoadEffectArgs = {
  attemptScope: AttemptScope;
  paceStateUpdate: (update: () => void) => void;
  runtimePortal: QuizRuntimePortal;
  portablePackage: QuizPackage | undefined;
  resolvedQuizId: string | undefined;
  resolvedAssignmentId: string | undefined;
  /** Real assignment of the student portal; unset for portable/preview/offline players, which never ask the server for a hand-in. */
  reviewAssignmentId?: string;
  /** Read once, at the first load: the attempt still to do goes before the last hand-in. */
  resumeAttempt?: boolean;
  startImmediately: boolean;
  quizPackageQuery: ReturnType<typeof useQuizPackageQuery>;
  setLoadState: Dispatch<SetStateAction<PlayerLoadState>>;
  setStarted: Dispatch<SetStateAction<boolean>>;
  setCurrentIndex: Dispatch<SetStateAction<number>>;
  setDrafts: Dispatch<SetStateAction<Record<string, AnswerPayload>>>;
  setSubmitting: Dispatch<SetStateAction<boolean>>;
  setSubmitError: Dispatch<SetStateAction<string | null>>;
  setSubmitDialogMode: Dispatch<SetStateAction<SubmitDialogMode | null>>;
  setReviewingSubmittedAttempt: Dispatch<SetStateAction<boolean>>;
  setTimeUp: Dispatch<SetStateAction<boolean>>;
};

export function usePlayerLoadEffect({
  attemptScope,
  paceStateUpdate,
  runtimePortal,
  portablePackage,
  resolvedQuizId,
  resolvedAssignmentId,
  reviewAssignmentId,
  resumeAttempt = false,
  startImmediately,
  quizPackageQuery,
  setLoadState,
  setStarted,
  setCurrentIndex,
  setDrafts,
  setSubmitting,
  setSubmitError,
  setSubmitDialogMode,
  setReviewingSubmittedAttempt,
  setTimeUp,
}: UsePlayerLoadEffectArgs) {
  // Only the first load may skip the hand-in: once this attempt is handed in, a reload of the package must show it.
  const resumeRef = useRef(resumeAttempt);

  useEffect(() => {
    let cancelled = false;

    if (!resolvedQuizId || !resolvedAssignmentId) {
      setLoadState({ status: "error", message: "Assessment identity is unavailable for this assignment." });
      return () => {
        cancelled = true;
      };
    }

    // A portable package turns the query off, and a disabled query with no data stays pending forever.
    if (!portablePackage && quizPackageQuery.isPending) {
      setLoadState({ status: "loading" });
      return () => {
        cancelled = true;
      };
    }

    paceStateUpdate(() => {
      if (cancelled) {
        return;
      }

      setLoadState({ status: "loading" });
      setStarted(startImmediately);
      setCurrentIndex(0);
      setDrafts({});
      setSubmitting(false);
      setSubmitError(null);
      setSubmitDialogMode(null);
      setReviewingSubmittedAttempt(false);
      setTimeUp(false);
    });

    async function load() {
      try {
        if (!resolvedAssignmentId || !resolvedQuizId) {
          throw new Error("Assessment identity is unavailable for this assignment.");
        }

        const storedSession = await localQuizAttemptStore.getSession(resolvedAssignmentId, resolvedQuizId, attemptScope);
        const queryResult = portablePackage ?? quizPackageQuery.data;
        let quizPackage = queryResult;
        if (!quizPackage && storedSession) {
          const offlineSnapshot = await getOfflineQuizSnapshot({
            scope: {
              accountId: attemptScope.accountId ?? "",
              tenantId: attemptScope.tenantId ?? "",
              workspace: attemptScope.portal ?? runtimePortal,
            },
            assignmentId: resolvedAssignmentId,
            quizId: resolvedQuizId,
            attemptId: storedSession.attemptId,
          });
          quizPackage = offlineSnapshot?.quizPackage;
        }
        if (!quizPackage) {
          throw quizPackageQuery.error ?? new Error("Quiz package is not available offline. Please reconnect to continue.");
        }
        const reusableSession =
          storedSession &&
          storedSession.packageHash === quizPackage.contentHash &&
          storedSession.quizVersion === quizPackage.quizVersion &&
          !isStaleSelfPracticeSession(storedSession) &&
          !(resumeRef.current && storedSession.status === "submitted")
            ? storedSession
            : null;

        // No usable local session: the server may already hold a hand-in (other browser, cleared data) to show instead of the start screen.
        // A failed lookup keeps the old behaviour (start screen).
        // A keyless package cannot be re-graded here: a stored hand-in shows the server's result (possibly locked) instead.
        const keyless = !canGradeLocally(getAllQuestions(quizPackage.quiz));
        const submission = (!reusableSession || (keyless && reusableSession.status === "submitted")) && reviewAssignmentId && !resumeRef.current
          ? await getLatestSubmittedAttempt(reviewAssignmentId, runtimePortal).catch(() => null)
          : null;
        // In memory only, like the review session: the key of a finished test never reaches the cached package.
        const reviewPackage = submission
          ? withSubmittedAnswerKey(prepareQuizPackageForAttempt(quizPackage, submission.attemptId), submission)
          : null;
        const serverAttempt = submission && reviewPackage ? buildAttemptFromLatestSubmitted(reviewPackage, submission) : null;
        const session = submission && reviewPackage && serverAttempt
          ? createReviewSession(resolvedAssignmentId, reviewPackage, submission, serverAttempt, attemptScope)
          : reusableSession ?? (await createFreshLocalSession(resolvedAssignmentId, quizPackage, attemptScope));
        const playablePackage = reviewPackage ?? prepareQuizPackageForAttempt(
          quizPackage,
          session.shuffleSeed ?? session.attemptId,
        );
        const attempt = serverAttempt ??
          (session.status === "submitted"
            // Keyless: a local grade is all zeros, so the score stays unknown rather than "Cố gắng lên / D".
            ? { ...gradeFinalAttemptLocally(playablePackage, session.attemptId, session.answers), ...(keyless ? { totalScore: null, percent: null } : {}) }
            : restoreCheckedAnswers(createEmptyAttempt(playablePackage, session.attemptId), playablePackage, session));

        if (cancelled) {
          return;
        }

        resumeRef.current = false;
        setDrafts(session.answers);
        setStarted(startImmediately || session.status === "submitted");
        setReviewingSubmittedAttempt(false);
        setLoadState({
          status: "ready",
          attempt,
          quizPackage: playablePackage,
          restored: Boolean(reusableSession && Object.keys(reusableSession.answers).length > 0),
          session,
        });
      } catch (error) {
        if (cancelled) {
          return;
        }

        setLoadState({
          status: "error",
          message: studentErrorText(error, "Không thể tải bài làm."),
        });
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [
    setCurrentIndex,
    setDrafts,
    setLoadState,
    setReviewingSubmittedAttempt,
    setStarted,
    setSubmitDialogMode,
    setSubmitError,
    setSubmitting,
    setTimeUp,
    attemptScope,
    paceStateUpdate,
    runtimePortal,
    portablePackage,
    resolvedQuizId,
    quizPackageQuery.data,
    quizPackageQuery.error,
    quizPackageQuery.isPending,
    resolvedAssignmentId,
    reviewAssignmentId,
    startImmediately,
  ]);
}
