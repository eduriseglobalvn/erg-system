import type { AnswerPayload, Attempt, Quiz, QuizPackage } from "@/domain/quiz/types";

export type LocalQuizAttemptStatus = "in_progress" | "submitting" | "submitted" | "submit_failed";
export type QuizRuntimePortal = "elearning" | "lms";

export type LocalQuizAttemptSession = {
  accountId?: string;
  attemptId: string;
  assignmentId: string;
  quizId: string;
  portal?: QuizRuntimePortal;
  packageHash: string;
  quizVersion: string;
  tenantId?: string;
  startedAt: string;
  updatedAt: string;
  submittedAt?: string;
  status: LocalQuizAttemptStatus;
  answers: Record<string, AnswerPayload>;
  bookmarkedQuestionIds: string[];
  clientEvents: Array<Record<string, unknown>>;
  serverStarted?: boolean;
  shuffleSeed?: string;
  startIdempotencyKey?: string;
  submitIdempotencyKey: string;
  /** Server-authoritative attempt timestamps/policy. */
  serverStartedAt?: string;
  serverTimeAtStart?: string;
  deadlineAt?: string;
  /** Minutes the assignment allows; set means the attempt is timed whatever the quiz mode. */
  durationMinutes?: number;
  /** The assignment's minutes as pushed since the start (0 = none of its own); durationMinutes stays the value at start. */
  laterDurationMinutes?: number;
  serverClockOffsetMs?: number;
  /** In-memory only: the server's submitted attempt shown for review; never written to IndexedDB. */
  reviewOnly?: boolean;
  /** Review session only: the server sent a result for every question, so per-question right/wrong can be shown. */
  serverResults?: boolean;
  /** Review session only: the server said no attempt is left. */
  attemptsExhausted?: boolean;
};

/** GET /lms/assignments/{id}/attempts/latest-submitted. */
export type LatestSubmittedAttempt = {
  attemptId: string;
  assignmentId: string;
  quizId: string;
  quizVersionId?: string | null;
  packageHash?: string | null;
  status: "submitted" | "graded" | "needs_review";
  score?: number | null;
  maxScore?: number | null;
  percent?: number | null;
  passed?: boolean | null;
  /** Kiểm tra: score fields and per-question results stay empty until this ISO instant. */
  resultsAvailableAt?: string | null;
  startedAt?: string | null;
  submittedAt?: string | null;
  answers: Record<string, AnswerPayload>;
  results: Record<string, {
    correct: boolean;
    partiallyRight: boolean;
    awardedPoints: number;
    maxPoints: number;
    needsManualGrade: boolean;
  }>;
  /** The assignment has no attempt left, so "Làm lại" is not offered. */
  attemptsExhausted?: boolean;
  /**
   * Answer key by question id, each entry shaped like the package's `answerKey`. Filled only for a test whose class
   * window has ended; `{}` while it is still held, for practice, and for a test with no end time.
   */
  answerKey?: Record<string, unknown>;
};

export type StartAttemptInput = {
  /** Absent for self-practice (no assignment). */
  assignmentId?: string;
  idempotencyKey: string;
  localAttemptId: string;
  packageHash: string;
  packageId: string;
  /** Self-practice part ("Phần k"), 1-based; only without an assignment. */
  part?: number;
  portal?: QuizRuntimePortal;
  quizId: string;
};

export type StartAttemptResult = {
  attemptId: string;
  startedAt?: string;
  /** Answers the server holds for a resumed attempt (saved drafts), by question id. */
  answers?: Record<string, AnswerPayload>;
  /** Practice questions already checked in this attempt: their saved answer is final. */
  checkedQuestionIds?: string[];
  policySnapshot?: {
    assignmentId?: string;
    quizId?: string;
    attemptId?: string;
    packageId?: string;
    packageHash?: string;
    quizVersion?: string;
    offlineAllowed?: boolean;
    deadlineAt?: string;
    expiresAt?: string;
    startedAt?: string;
    serverTimeAtStart?: string;
    /** Server clock when the response was built. */
    serverTime?: string;
    durationMinutes?: number;
    /** On a resume only: the assignment's own minutes now (0 = none). */
    currentDurationMinutes?: number;
  };
};

export type FinalSubmitPayload = {
  packageHash: string;
  quizVersion: string;
  startedAt: string;
  submittedAt: string;
  durationMs: number;
  answers: Record<string, AnswerPayload>;
  clientResult: {
    score: number;
    maxScore: number;
    percent: number;
  };
  clientEvents: Array<Record<string, unknown>>;
};

export type SubmitAttemptInput = {
  attemptId: string;
  idempotencyKey: string;
  payload: FinalSubmitPayload;
  portal?: QuizRuntimePortal;
  quiz: Quiz;
  quizPackage: QuizPackage;
};

export type SaveAttemptDraftPayload = {
  /** Only answers changed since the last save; null removes that question's answer on the server. */
  answers: Record<string, AnswerPayload | null>;
  packageHash?: string;
  quizVersion?: string;
  events?: Array<Record<string, unknown>>;
  client?: Record<string, unknown>;
};

export type RuntimeServerAttemptSnapshot = {
  id: string;
  assignmentId?: string;
  quizId?: string;
  studentId?: string;
  packageId?: string;
  packageHash?: string;
  status?: string;
  answers?: Record<string, unknown>;
  score?: number;
  maxScore?: number;
  percent?: number;
  passed?: boolean;
  startedAt?: string;
  submittedAt?: string;
  updatedAt?: string;
  policySnapshot?: StartAttemptResult["policySnapshot"];
};

export type SaveAttemptDraftInput = {
  attemptId: string;
  payload: SaveAttemptDraftPayload;
  portal?: QuizRuntimePortal;
};

export type SaveAttemptAnswerPayload = {
  answer: AnswerPayload;
  answeredAt: string;
  clientResult?: Record<string, unknown>;
};

export type SaveAttemptAnswerInput = {
  attemptId: string;
  payload: SaveAttemptAnswerPayload;
  portal?: QuizRuntimePortal;
  questionId: string;
};

export type SaveAttemptAnswerResult = {
  attemptId: string;
  questionId: string;
  saved: boolean;
};

export type SyncAttemptPayload = {
  packageHash: string;
  quizVersion?: string;
  attempt?: Record<string, unknown>;
  events: Array<Record<string, unknown>>;
  client?: Record<string, unknown>;
};

export type SyncAttemptInput = {
  attemptId: string;
  payload: SyncAttemptPayload;
  portal?: QuizRuntimePortal;
  operationId?: string;
  idempotencyKey?: string;
  expectedVersion?: number;
  throwOnConflict?: boolean;
};

export type SyncAttemptResult = {
  status: string;
  serverAttempt?: RuntimeServerAttemptSnapshot;
  conflicts: string[];
};

export type LoadedQuizRuntime = {
  attempt: Attempt;
  quizPackage: QuizPackage;
  restored: boolean;
  session: LocalQuizAttemptSession;
};
