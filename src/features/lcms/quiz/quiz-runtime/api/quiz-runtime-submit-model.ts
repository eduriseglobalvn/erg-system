import { createAttemptSession, gradeAttemptLocally } from "@/domain/quiz/assessment-engine";
import { canGradeLocally, getAllQuestions, hasAnswerKey, normalizeAnswerForSubmission, scoreQuestion } from "@/domain/quiz/quiz";
import type { Attempt, Quiz, QuizPackage } from "@/domain/quiz/types";
import type { FinalSubmitPayload, LatestSubmittedAttempt, RuntimeServerAttemptSnapshot, SubmitAttemptInput } from "@/features/lcms/quiz/quiz-runtime/types/quiz-runtime-types";
import { isRecord } from "@/domain/quiz/quiz-value-normalizers";
import { restoreQuizAnswerKey } from "@/features/lcms/quiz/quiz-runtime/api/quiz-runtime-package-normalizer";

export type BackendSubmitAttemptResponse =
  | Attempt
  | BackendSubmitAttemptAggregate
  | {
      attempt?: Attempt;
      result?: Attempt;
    };

type BackendSubmitAttemptAggregate = {
  /** null while a Kiểm tra result is locked until resultsAvailableAt. */
  score?: number | null;
  maxScore?: number | null;
  percent?: number | null;
  passed?: boolean | null;
  resultsAvailableAt?: string | null;
};

export function buildClientSubmitPayload(input: {
  answers: FinalSubmitPayload["answers"];
  attemptId: string;
  clientEvents: FinalSubmitPayload["clientEvents"];
  quizPackage: QuizPackage;
  startedAt: string;
  submittedAt: string;
}): FinalSubmitPayload {
  const clientAttempt = gradeFinalAttemptLocally(input.quizPackage, input.attemptId, input.answers);

  return {
    packageHash: input.quizPackage.contentHash,
    quizVersion: input.quizPackage.quizVersion,
    startedAt: input.startedAt,
    submittedAt: input.submittedAt,
    durationMs: Math.max(0, Date.parse(input.submittedAt) - Date.parse(input.startedAt)),
    answers: input.answers,
    clientResult: {
      score: clientAttempt.totalScore ?? 0,
      maxScore: clientAttempt.maxScore,
      percent: clientAttempt.percent ?? 0,
    },
    clientEvents: input.clientEvents,
  };
}

export function createEmptyAttempt(quizPackage: QuizPackage, attemptId: string): Attempt {
  return createAttemptSession(quizPackage, attemptId).attempt;
}

export function gradeFinalAttemptLocally(
  quizPackage: QuizPackage,
  attemptId: string,
  answers: FinalSubmitPayload["answers"],
): Attempt {
  const session = createAttemptSession(quizPackage, attemptId);
  return gradeAttemptLocally(session, answers).attempt;
}

/** The latest-submitted response carries a result for every question (rows missing: per-question outcome unknown, BUG-074). */
export function hasServerResults(quizPackage: QuizPackage, submission: LatestSubmittedAttempt): boolean {
  return getAllQuestions(quizPackage.quiz).every((question) => Boolean(submission.results?.[question.id]));
}

/**
 * A finished test (class window over) comes back with its answer key: put it into the review package so every
 * question can show what was right (#457). Only for the package the attempt was taken on, and only with a result
 * for every question: a key makes the review trust each result, and a missing one would read as wrong (BUG-074).
 */
export function withSubmittedAnswerKey(quizPackage: QuizPackage, submission: LatestSubmittedAttempt): QuizPackage {
  const answerKey = submission.answerKey ?? {};
  if (Object.keys(answerKey).length === 0 || submission.packageHash !== quizPackage.contentHash || !hasServerResults(quizPackage, submission)) {
    return quizPackage;
  }
  return { ...quizPackage, quiz: restoreQuizAnswerKey(quizPackage.quiz, answerKey) };
}

/**
 * The attempt the server already graded, rebuilt for the result/review screens. Per-question results are the
 * server's; an answer the student never gave stays empty. An old hand-in has no per-question rows: with the key in the
 * package its answers are graded here, but only when that gives the server's score; otherwise they stay unknown.
 */
export function buildAttemptFromLatestSubmitted(quizPackage: QuizPackage, submission: LatestSubmittedAttempt): Attempt {
  const questions = getAllQuestions(quizPackage.quiz);
  const regraded = hasServerResults(quizPackage, submission) ? null : regradeLikeServer(quizPackage, submission);
  const answers = regraded ?? Object.fromEntries(
    questions.map((question) => {
      const result = submission.results[question.id];
      return [
        question.id,
        {
          questionId: question.id,
          input: normalizeAnswerForSubmission(question, submission.answers[question.id]),
          result: {
            questionId: question.id,
            correct: Boolean(result?.correct),
            partiallyRight: Boolean(result?.partiallyRight),
            awardedPoints: result?.awardedPoints ?? 0,
            maxPoints: result?.maxPoints ?? question.points,
            message: "",
            ...(result?.needsManualGrade ? { pendingReview: true } : {}),
            // The numeric field reads its reference answer from the result only; with the key restored it is known.
            ...(question.kind === "numeric" && hasAnswerKey(question) ? { correctNumericValue: scoreQuestion(question, {}).correctNumericValue } : {}),
          },
        },
      ];
    }),
  ) as Attempt["answers"];
  const records = Object.values(answers);
  const locked = Boolean(submission.resultsAvailableAt) && submission.score == null;
  const totalScore = locked ? null : submission.score ?? records.reduce((sum, record) => sum + record.result.awardedPoints, 0);
  const maxScore = submission.maxScore ?? records.reduce((sum, record) => sum + record.result.maxPoints, 0);

  return {
    id: submission.attemptId,
    quizId: quizPackage.quizId,
    answers,
    submittedCount: questions.length,
    totalQuestions: questions.length,
    totalScore,
    maxScore,
    percent: totalScore == null ? null : submission.percent ?? (maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0),
    passed: Boolean(submission.passed),
    resultsAvailableAt: submission.resultsAvailableAt ?? null,
    ...(regraded || hasServerResults(quizPackage, submission) ? {} : { resultsUnknown: true }),
  };
}

function regradeLikeServer(quizPackage: QuizPackage, submission: LatestSubmittedAttempt): Attempt["answers"] | null {
  const questions = getAllQuestions(quizPackage.quiz);
  if (typeof submission.percent !== "number" || !canGradeLocally(questions)) return null;
  const inputs = Object.fromEntries(questions.map((question) => [question.id, normalizeAnswerForSubmission(question, submission.answers[question.id])]));
  const local = gradeFinalAttemptLocally(quizPackage, submission.attemptId, inputs);
  return Math.abs((local.percent ?? 0) - submission.percent) <= 1 ? local.answers : null;
}

export function normalizeSubmitResponse(response: BackendSubmitAttemptResponse, input: SubmitAttemptInput): Attempt {
  if (isAttempt(response)) {
    return response;
  }

  const record: Record<string, unknown> = isRecord(response) ? response : {};
  if (record.attempt && isAttempt(record.attempt)) {
    return record.attempt;
  }

  if (record.result && isAttempt(record.result)) {
    return record.result;
  }

  if (isSubmitAggregate(response)) {
    return aggregateSubmitResponseToAttempt(response, input);
  }

  throw new Error("Submit attempt response is missing a valid attempt result.");
}

function aggregateSubmitResponseToAttempt(response: BackendSubmitAttemptAggregate, input: SubmitAttemptInput): Attempt {
  const allQuestions = getAllQuestions(input.quizPackage.quiz);
  // The backend returns totals only. With the keys in the package, per-question results are re-graded here
  // (totals stay the server's); without keys they stay unknown placeholders and the UI hides them.
  const answers = canGradeLocally(allQuestions)
    ? gradeFinalAttemptLocally(input.quizPackage, input.attemptId, input.payload.answers).answers
    : Object.fromEntries(
    Object.entries(input.payload.answers).map(([questionId, answer]) => [
      questionId,
      {
        questionId,
        input: answer,
        result: {
          questionId,
          correct: false,
          partiallyRight: false,
          awardedPoints: 0,
          maxPoints: 0,
        },
      },
    ]),
  ) as Attempt["answers"];
  const totalQuestions = allQuestions.length;

  return {
    id: input.attemptId,
    quizId: input.quiz.id,
    answers,
    submittedCount: Object.keys(input.payload.answers).length,
    totalQuestions,
    totalScore: response.score ?? null,
    maxScore: response.maxScore ?? totalQuestions,
    percent: response.percent ?? null,
    passed: Boolean(response.passed),
    resultsAvailableAt: response.resultsAvailableAt ?? null,
  };
}

function isAttempt(value: unknown): value is Attempt {
  return Boolean(
    value &&
      typeof value === "object" &&
      "id" in value &&
      "answers" in value &&
      "submittedCount" in value &&
      "totalScore" in value &&
      "maxScore" in value,
  );
}

function isSubmitAggregate(value: unknown): value is BackendSubmitAttemptAggregate {
  return Boolean(
    value &&
      typeof value === "object" &&
      (("score" in value && "maxScore" in value && "percent" in value && "passed" in value) || "resultsAvailableAt" in value),
  );
}

export function isServerAttemptSnapshot(value: unknown): value is RuntimeServerAttemptSnapshot {
  return Boolean(
    value &&
      typeof value === "object" &&
      typeof (value as { id?: unknown }).id === "string",
  );
}

export function countAnsweredQuestions(quiz: Quiz, answers: FinalSubmitPayload["answers"]) {
  return getAllQuestions(quiz).filter((question) => Boolean(answers[question.id])).length;
}
