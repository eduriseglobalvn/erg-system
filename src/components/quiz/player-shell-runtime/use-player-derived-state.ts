import { createElement, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { toast } from "sonner";

import type { PlayerLoadState } from "@/components/quiz/player-shell-runtime-model";
import { attemptDeadlineMs, serverNowMs } from "@/components/quiz/player-shell-utils";
import { deviceKind } from "@/components/quiz/player-shell-runtime/device-kind";
import { createInitialAnswer, getAllQuestions, isAnswerComplete } from "@/domain/quiz/quiz";
import type { AnswerPayload } from "@/domain/quiz/types";
import { hasApiBase } from "@/lib/api-client";
import { useRealtimeTopic } from "@/lib/realtime/use-realtime-topic";
// Inline: a stylesheet of its own would add an entry to the shell's preload list.
import takenOverCss from "./attempt-taken-over.css?inline";

export function usePlayerDerivedState({
  currentIndex,
  drafts,
  loadState,
  portableOffline = false,
  reviewingSubmittedAttempt,
  saveSession,
  setLoadState,
  timeUp,
}: {
  currentIndex: number;
  drafts: Record<string, AnswerPayload>;
  loadState: PlayerLoadState;
  portableOffline?: boolean;
  reviewingSubmittedAttempt: boolean;
  /** Keeps a pushed change of time on the device: the attempt store belongs to features. */
  saveSession: (session: NonNullable<Extract<PlayerLoadState, { status: "ready" }>["session"]>) => unknown;
  setLoadState: Dispatch<SetStateAction<PlayerLoadState>>;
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
  // Only a test runs on the quiz's own clock.
  const quizSeconds = isTestingMode ? Math.max(activeQuiz?.settings.timeLimitMinutes ?? 0, 0) * 60 : 0;
  // A practice quiz assigned with a time limit is cut off by the server too, so it gets the same clock (BUG-G-009).
  const timed = isTestingMode || (activeSession?.durationMinutes ?? 0) > 0;
  // The teacher may change the time while the attempt runs: the server pushes a `timing` frame with the deadline in
  // force (null = no limit) and the assignment's own minutes (null or 0 = none).
  const liveAttemptId = activeSession?.serverStarted && !portableOffline && hasApiBase() ? activeSession.attemptId : null;
  // Said once per attempt: closed by the student, it does not come back on a reconnect.
  const toldTakenOver = useRef<string | null>(null);
  // The open subscription is also the student's presence for the teacher's live view: which question, tab hidden.
  // One id per page load: a reconnect of the same page is not counted as a new open on the teacher's view.
  const [openId] = useState(() => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
  // `question`: the runtime id, so the teacher sees the original package number even when the order is shuffled.
  const questionId = currentQuestion?.id;
  const presence = () => ({ index: currentIndex, question: questionId, hidden: document.visibilityState === "hidden", openId, device: deviceKind() });
  const { send } = useRealtimeTopic(liveAttemptId ? `attempt:${liveAttemptId}` : null, (frame) => {
    // The same attempt was opened on another device: the server ends this subscription (not renewed) and flags it.
    if (frame.type === "taken_over") {
      if (toldTakenOver.current === liveAttemptId) return;
      toldTakenOver.current = liveAttemptId;
      const message = (frame.data as { message?: string } | undefined)?.message;
      toast.error(message || "Bài này vừa được mở trên một thiết bị khác. Em chỉ nên làm tiếp trên một máy, nộp ở máy nào thì tính bài ở máy đó. Giáo viên sẽ thấy cảnh báo làm hộ.", { id: "attempt-taken-over", closeButton: true, duration: Infinity, classNames: { closeButton: "attempt-close" }, description: createElement("style", null, takenOverCss) });
      return;
    }
    if (frame.type !== "timing" || !liveAttemptId) return;
    const data = frame.data as { deadlineAt?: string | null; durationMinutes?: number | null } | undefined;
    const timing = { deadlineAt: data?.deadlineAt ?? undefined, laterDurationMinutes: data?.durationMinutes ?? 0 };
    if (activeSession && timing.deadlineAt === activeSession.deadlineAt && timing.laterDurationMinutes === activeSession.laterDurationMinutes) return;
    // Into the session, and onto the device: a reload before the socket connects keeps what was given.
    setLoadState((state) => (state.status === "ready" && state.session.attemptId === liveAttemptId
      ? { ...state, session: { ...state.session, ...timing } }
      : state));
    if (activeSession && !activeSession.reviewOnly && activeSession.status !== "submitted") {
      void saveSession({ ...activeSession, ...timing });
    }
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
  const deadlineAt = timed && activeSession && (activeSession.serverStarted || portableOffline)
    ? attemptDeadlineMs(activeSession, quizSeconds, portableOffline)
    : null;
  const attemptServerNowMs = activeSession ? serverNowMs(activeSession, undefined, portableOffline) : null;
  const attemptExpired = timeUp || (deadlineAt !== null && attemptServerNowMs !== null && attemptServerNowMs >= deadlineAt);

  return {
    activeAttempt, activePackage, activeQuestion, activeQuiz, activeSession, allQuestionsAnswered, attemptCompleted,
    attemptExpired, currentAnswerComplete, deadlineAt, draftAnswer, isFirstQuestion, isLastQuestion, isTestingMode,
    isTrainingMode, lastResult, questions, reviewingAttempt, submitFailed, submitted,
  };
}
