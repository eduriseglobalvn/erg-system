import { attemptDeadlineMs, serverNowMs } from "@/components/quiz/player-shell-utils";
import type { LocalQuizAttemptSession, QuizRuntimePortal } from "@/domain/quiz/quiz-runtime-types";
import type { QuizPackage } from "@/domain/quiz/types";
import { withServerTiming } from "@/features/lcms/quiz/player/server-timing";
import { getAttemptTiming } from "@/features/lcms/quiz/quiz-runtime/api/quiz-runtime-attempt-timing-api";

/** The longest the automatic hand-in waits for an answer. */
const PATIENCE_MS = 3000;

export type TimeUpAnswer = { kind: "submit" } | { kind: "later"; session: LocalQuizAttemptSession };

/**
 * The clock reached zero: has the server got a later end? Anything else means hand in (#697), a closed attempt too:
 * one closed with nothing in it is graded from the answers that arrive now.
 */
export async function askAtTimeUp(session: LocalQuizAttemptSession, quizPackage: QuizPackage, portal: QuizRuntimePortal): Promise<TimeUpAnswer> {
  const gaveUp = new Promise<null>((resolve) => setTimeout(resolve, PATIENCE_MS, null));
  const answer = await Promise.race([getAttemptTiming(session.attemptId, portal).catch(() => null), gaveUp]);
  if (answer?.status !== "in_progress") return { kind: "submit" };

  const { mode, timeLimitMinutes } = quizPackage.quiz.settings;
  const quizSeconds = mode === "testing" ? Math.max(timeLimitMinutes ?? 0, 0) * 60 : 0;
  const next = withServerTiming(session, answer);
  const end = attemptDeadlineMs(next, quizSeconds);
  return end === null || end > (serverNowMs(next) ?? Date.now()) ? { kind: "later", session: next } : { kind: "submit" };
}
