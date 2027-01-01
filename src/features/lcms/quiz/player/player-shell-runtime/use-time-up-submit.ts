import { studentErrorText } from "@/lib/api-client/student-error-text";
import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

import type { PlayerLoadState, SubmitDialogMode } from "@/components/quiz/player-shell-runtime-model";
import { createEmptyAttempt, localQuizAttemptStore } from "@/features/lcms/quiz/quiz-runtime";
import { attemptDeadlineMs } from "@/components/quiz/player-shell-utils";
import { askAtTimeUp } from "./ask-at-time-up";
import type { LocalQuizAttemptSession, QuizRuntimePortal } from "@/domain/quiz/quiz-runtime-types";
import type { Attempt, QuizPackage } from "@/domain/quiz/types";

export type UseTimeUpSubmitArgs = {
  activeAttempt: Attempt | null;
  activePackage: QuizPackage | null;
  activeSession: LocalQuizAttemptSession | null;
  attemptCompleted: boolean;
  attemptScope: { accountId?: string; portal: QuizRuntimePortal; tenantId: string };
  isTestingMode: boolean;
  started: boolean;
  submitReadyAttempt: (
    readyPackage: QuizPackage,
    readySession: LocalQuizAttemptSession,
    currentAttempt: Attempt | null,
  ) => Promise<void>;
  submitting: boolean;
  timeUp: boolean;
  setLoadState: Dispatch<SetStateAction<PlayerLoadState>>;
  setSubmitDialogMode: Dispatch<SetStateAction<SubmitDialogMode | null>>;
  setSubmitError: Dispatch<SetStateAction<string | null>>;
  setSubmitting: Dispatch<SetStateAction<boolean>>;
  setTimeUp: Dispatch<SetStateAction<boolean>>;
};

export type TimeUpPhase = "idle" | "submitting" | "waiting-network" | "failed";

/**
 * Auto-submits once when the deadline passes (testing mode only). Guarded by a ref keyed on the
 * attempt id so re-renders / StrictMode / refocus cannot double-fire; a failed offline submit
 * is retried when the browser comes back online (answers stay in the local session store).
 */
export function useTimeUpSubmit({
  activeAttempt,
  activePackage,
  activeSession,
  attemptCompleted,
  attemptScope,
  isTestingMode,
  started,
  submitReadyAttempt,
  submitting,
  timeUp,
  setLoadState,
  setSubmitDialogMode,
  setSubmitError,
  setSubmitting,
  setTimeUp,
}: UseTimeUpSubmitArgs) {
  const firedForRef = useRef<string | null>(null);
  // The end the server was last asked about: one question per end, never a loop.
  const askedRef = useRef<string | null>(null);
  const [phase, setPhase] = useState<TimeUpPhase>("idle");
  const [retryTick, setRetryTick] = useState(0);

  const retry = useCallback(() => {
    firedForRef.current = null;
    // The network is back: the time may have been extended while it was away.
    askedRef.current = null;
    setRetryTick((value) => value + 1);
  }, []);

  useEffect(() => {
    if (phase !== "waiting-network") return;
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [phase, retry]);

  // More time arrived after a hand-in that did not go through: the cover goes, and the new end hands in again.
  if (!timeUp && !submitting && phase !== "idle") setPhase("idle");
  useEffect(() => {
    if (timeUp || submitting || firedForRef.current === null) return;
    firedForRef.current = null;
    setSubmitError(null);
  }, [timeUp, submitting, setSubmitError]);

  useEffect(() => {
    if (!started || !isTestingMode || attemptCompleted || !timeUp || submitting || !activePackage || !activeSession) {
      return;
    }
    if (firedForRef.current === activeSession.attemptId) return;
    firedForRef.current = activeSession.attemptId;
    // A "Nộp bài?" dialog left open would offer a second submit (button / Enter) on top of this one.
    setSubmitDialogMode(null);

    void (async () => {
      setPhase("submitting");
      setSubmitting(true);
      try {
        const end = `${activeSession.attemptId}:${attemptDeadlineMs(activeSession, 0)}:${activeSession.laterDurationMinutes}`;
        if (activeSession.serverStarted && askedRef.current !== end) {
          askedRef.current = end;
          const answer = await askAtTimeUp(activeSession, activePackage, attemptScope.portal);
          if (answer.kind === "later") {
            // After a hand-in that failed offline the stored session says so: it is running again.
            // Only the time is new: the device's stored copy may hold later answers than the one on screen.
            const stored = await localQuizAttemptStore.getSession(activeSession.assignmentId, activeSession.quizId, attemptScope);
            const { deadlineAt, laterDurationMinutes, serverClockOffsetMs } = answer.session;
            const session: LocalQuizAttemptSession = {
              ...(stored?.attemptId === activeSession.attemptId ? stored : activeSession),
              deadlineAt,
              laterDurationMinutes,
              serverClockOffsetMs,
              status: "in_progress",
            };
            await localQuizAttemptStore.saveSession(session);
            setLoadState((state) => (state.status === "ready" && state.session.attemptId === session.attemptId ? { ...state, session } : state));
            setSubmitError(null);
            setTimeUp(false);
            setPhase("idle");
            firedForRef.current = null;
            return;
          }
        }
        await submitReadyAttempt(activePackage, activeSession, activeAttempt);
        setPhase("idle");
      } catch (error) {
        const latestSession =
          (await localQuizAttemptStore.getSession(activeSession.assignmentId, activeSession.quizId, attemptScope)) ?? activeSession;
        const failedSession = await localQuizAttemptStore.markSubmitFailed(
          latestSession,
          studentErrorText(error, "Nộp bài không thành công."),
        );
        setSubmitError(studentErrorText(error, "Nộp bài không thành công. Vui lòng thử lại."));
        setPhase(typeof navigator !== "undefined" && !navigator.onLine ? "waiting-network" : "failed");
        setLoadState({
          status: "ready",
          attempt: activeAttempt ? { ...activeAttempt, id: latestSession.attemptId } : createEmptyAttempt(activePackage, latestSession.attemptId),
          quizPackage: activePackage,
          restored: false,
          session: failedSession,
        });
      } finally {
        setSubmitting(false);
      }
    })();
  }, [started, isTestingMode, attemptCompleted, timeUp, submitting, activePackage, activeSession, activeAttempt, attemptScope, submitReadyAttempt, retryTick, setLoadState, setSubmitDialogMode, setSubmitError, setSubmitting, setTimeUp]);

  return { phase: attemptCompleted ? ("idle" as const) : phase, retry };
}
