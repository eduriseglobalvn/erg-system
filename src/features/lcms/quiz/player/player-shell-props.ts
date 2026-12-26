import type { ReactNode } from "react";

import type { QuizWelcomeMeta } from "@/components/quiz/quiz-welcome-screen";
import type { LocalQuizAttemptSession, QuizRuntimePortal } from "@/domain/quiz/quiz-runtime-types";
import type { Attempt, QuizPackage } from "@/domain/quiz/types";
import type { QuizSeason } from "@/domain/seasonal/quiz-season";

export type PlayerShellProps = {
  assignmentId?: string;
  quizId?: string;
  /** Name of the assignment the student opened; shown instead of the quiz's own title (a draft quiz is still "Bài kiểm tra mới"). */
  title?: string;
  /** A verified .ergquiz package can use this same player without a second UI. */
  portablePackage?: QuizPackage;
  /** Portable packages may run without an online attempt endpoint. */
  portableOffline?: boolean;
  /** Question-only artifacts bypass the course welcome surface. */
  startImmediately?: boolean;
  /** The student goes on with, or was granted, an attempt after a hand-in: open it instead of the last hand-in's result. */
  resumeAttempt?: boolean;
  /** Self-practice part (BUG-035): only these questions are played and the server grades only them. */
  practicePart?: { part: number; questionIds: readonly string[] };
  runtimePortal?: QuizRuntimePortal;
  welcomeMeta?: QuizWelcomeMeta;
  /** Christmas decoration, set only by the student portal for homework and self-practice; absent means the plain player. */
  season?: QuizSeason;
  /** Web top bar back button ("Bài tập" / "Thoát"); without it the player goes back in history. */
  onExit?: () => void;
  /** Portable exams: opaque account id (class + student code) used as the attempt scope. */
  identityAccountId?: string;
  /** Portable exams: extra result-screen actions (export). Receives the finished attempt. */
  renderResultActions?: (context: { attempt: Attempt; session: LocalQuizAttemptSession; quizPackage: QuizPackage }) => ReactNode;
  /** Student portal: where the attempt is, for the Back guard and integrity checks. */
  onPhaseChange?: (phase: QuizPlayerPhase) => void;
  /** Student portal: every answer change, for answer-timing checks. */
  onAnswer?: (questionId: string) => void;
  /** Student portal: extra client events appended to the final submit (integrity counters). */
  submitEvents?: () => Array<Record<string, unknown>>;
};

export type QuizPlayerPhase = "welcome" | "taking" | "done";
