import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import type { PlayerLoadState } from "@/components/quiz/player-shell-runtime-model";
import { attemptDeadlineMs, serverNowMs } from "@/components/quiz/player-shell-utils";
import { deviceKind } from "@/components/quiz/player-shell-runtime/device-kind";
import { createInitialAnswer, getAllQuestions, isAnswerComplete } from "@/domain/quiz/quiz";
import type { AnswerPayload } from "@/domain/quiz/types";
import { hasApiBase } from "@/lib/api-client";
import { useRealtimeTopic } from "@/lib/realtime/use-realtime-topic";

export function usePlayerDerivedState({
  currentIndex,
  drafts,
  loadState,
  portableOffline = false,
  reviewingSubmittedAttempt,
  timeUp,
}: {
  currentIndex: number;
  drafts: Record<string, AnswerPayload>;
  loadState: PlayerLoadState;
  portableOffline?: boolean;
  reviewingSubmittedAttempt: boolean;
  timeUp: boolean;
}) {
  const quizPackage = loadState.status === "ready" ? loadState.quizPackage : null;
  const session = loadState.status === "ready" ? loadState.session : null;
  const quiz = quizPackage?.quiz ?? null;
  const attempt = loadState.status === "ready" ? loadState.attempt : null;
  const questions = useMemo(() => (quiz ? getAllQuestions(quiz) : []), [quiz]);
  const currentQuestion = questions[currentIndex];

  const activeQuiz = quiz;
  const activeAttempt = attempt;
  const activePackage = quizPackage;
  const activeSession = session;
  const activeQuestion = currentQuestion ?? null;
  const submitFailed = activeSession?.status === "submit_failed";
  const isTrainingMode = activeQuiz?.settings.mode === "training";
  const isTestingMode = activeQuiz?.settings.mode === "testing";
  const attemptCompleted = Boolean(activeAttempt && activeAttempt.submittedCount === questions.length && questions.length > 0);
  const reviewingAttempt = attemptCompleted && reviewingSubmittedAttempt;
  const currentRecord = activeQuestion && activeAttempt ? activeAttempt.answers[activeQuestion.id] : undefined;
  const submitted = Boolean(currentRecord);
  const storedAnswer = activeQuestion ? currentRecord?.input ?? drafts[activeQuestion.id] : undefined;
  const draftAnswer = activeQuestion ? storedAnswer ?? createInitialAnswer(activeQuestion) : {};
  const currentAnswerComplete = activeQuestion ? isAnswerComplete(activeQuestion, drafts[activeQuestion.id]) : false;
  const allQuestionsAnswered = questions.every((question) =>
    isAnswerComplete(question, drafts[question.id]),
  );
  const lastResult = currentRecord?.result ?? null;
  const isFirstQuestion = currentIndex === 0;
  const isLastQuestion = currentIndex === questions.length - 1;
  const testingDurationSeconds = Math.max(activeQuiz?.settings.timeLimitMinutes ?? 0, 0) * 60;
  // A practice quiz assigned with a time limit is cut off by the server too, so it gets the same clock (BUG-G-009).
  const timed = isTestingMode || (activeSession?.durationMinutes ?? 0) > 0;
  // The teacher may change the time while the attempt runs: the server pushes a `timing` frame with the deadline in
  // force (null = no limit) and the assignment's own minutes (null or 0 = none).
  const liveAttemptId = activeSession?.serverStarted && !portableOffline && hasApiBase() ? activeSession.attemptId : null;
  const [pushed, setPushed] = useState<{ attemptId: string; deadlineAt?: string; durationMinutes: number } | null>(null);
  // The open subscription is also the student's presence for the teacher's live view: which question, tab hidden.
  // One id per page load: a reconnect of the same page is not counted as a new open on the teacher's view.
  const [openId] = useState(() => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
  // `question`: the runtime id, so the teacher sees the original package number even when the order is shuffled.
  const questionId = currentQuestion?.id;
  const presence = () => ({ index: currentIndex, question: questionId, hidden: document.visibilityState === "hidden", openId, device: deviceKind() });
  const { send } = useRealtimeTopic(liveAttemptId ? `attempt:${liveAttemptId}` : null, (frame) => {
    // The same attempt was opened on another device: the server ends this subscription (not renewed) and flags it.
    if (frame.type === "taken_over") {
      const message = (frame.data as { message?: string } | undefined)?.message;
      toast.error(message || "Bài này vừa được mở trên một thiết bị khác, nên đã đóng ở thiết bị này.", { id: "attempt-taken-over", duration: Infinity });
      return;
    }
    if (frame.type !== "timing" || !liveAttemptId) return;
    const data = frame.data as { deadlineAt?: string | null; durationMinutes?: number | null } | undefined;
    setPushed({ attemptId: liveAttemptId, deadlineAt: data?.deadlineAt ?? undefined, durationMinutes: data?.durationMinutes ?? 0 });
  }, { subscribeData: presence });
  useEffect(() => {
    if (!liveAttemptId) return;
    const report = () => send("presence", { index: currentIndex, question: questionId, hidden: document.visibilityState === "hidden" });
    // pagehide, not unload (Safari / bfcache): the page says it is closing, so its hide is not a tab leave.
    const leave = () => send("presence", { index: currentIndex, question: questionId, hidden: true, leaving: true });
    report();
    document.addEventListener("visibilitychange", report);
    window.addEventListener("pagehide", leave);
    return () => {
      document.removeEventListener("visibilitychange", report);
      window.removeEventListener("pagehide", leave);
    };
  }, [currentIndex, liveAttemptId, questionId, send]);
  const push = pushed && pushed.attemptId === liveAttemptId ? pushed : null;
  const startedDeadline = timed && activeSession && (activeSession.serverStarted || portableOffline)
    ? attemptDeadlineMs(activeSession, testingDurationSeconds, portableOffline)
    : null;
  // A pushed null lifts the assignment limit; a test still keeps its own quiz clock.
  // Same rule as a fresh load: own minutes = the server's deadline; none = the earlier of it and the quiz's limit.
  // An attempt that started without own minutes: the server keeps the due date as its floor and pushes that, so the
  // minutes given since count from the start, never below the quiz's clock (and never onto an attempt that had none).
  let deadlineAt = startedDeadline;
  if (push && activeSession) {
    const quizSeconds = isTestingMode ? testingDurationSeconds : 0;
    const startedWithOwn = (activeSession.durationMinutes ?? 0) > 0;
    deadlineAt = attemptDeadlineMs(
      { ...activeSession, deadlineAt: push.deadlineAt, durationMinutes: startedWithOwn ? push.durationMinutes : 0 },
      startedWithOwn || quizSeconds === 0 ? quizSeconds : Math.max(quizSeconds, push.durationMinutes * 60),
    );
  }
  const attemptServerNowMs = activeSession ? serverNowMs(activeSession, undefined, portableOffline) : null;
  const attemptExpired = timeUp || (deadlineAt !== null && attemptServerNowMs !== null && attemptServerNowMs >= deadlineAt);

  return {
    activeAttempt, activePackage, activeQuestion, activeQuiz, activeSession, allQuestionsAnswered, attemptCompleted,
    attemptExpired, currentAnswerComplete, deadlineAt, draftAnswer, isFirstQuestion, isLastQuestion, isTestingMode,
    isTrainingMode, lastResult, questions, reviewingAttempt, submitFailed, submitted,
  };
}
