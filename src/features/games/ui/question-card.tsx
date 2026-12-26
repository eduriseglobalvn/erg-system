import Box from "@mui/material/Box";
import { useEffect, useRef, useState, type ComponentProps } from "react";

import { MobilePlayerShell } from "@/components/quiz/mobile-player-shell";
import { AnswerKeyCard } from "@/components/quiz/player-shell-parts";
import { defaultResultDisplay } from "@/components/quiz/player-shell-runtime-model";
import { PlayerDesktopLayout } from "@/components/quiz/player-shell-runtime/player-desktop-layout";
import { buildTakingCells, pickChoiceAnswer } from "@/components/quiz/player-shell-runtime/player-shell-runtime-helpers";
import { buildPlayerStyles } from "@/components/quiz/player-shell-runtime/player-shell-styles";
import { usePlayerKeyboard } from "@/components/quiz/player-shell-runtime/use-player-keyboard";
import { PracticeFeedbackPanel } from "@/components/quiz/practice-feedback-panel";
import { QuestionRenderer } from "@/components/quiz/question-renderer";
import { QuizThemeSurface } from "@/components/quiz/quiz-theme-surface";
import { createInitialAnswer, isAnswerComplete, normalizeAnswerForSubmission, scoreQuestion } from "@/domain/quiz/quiz";
import { defaultQuizTheme } from "@/domain/quiz/quiz-theme-catalog";
import type { AnswerPayload, Attempt, Question, Quiz } from "@/domain/quiz/types";
import { useIsMobile } from "@/hooks/use-mobile";
import { ergEnterpriseTokens as tk } from "@/themes/erg-enterprise-tokens";


const TYPED = ["short_answer", "numeric", "fill_blank"];
/** Kinds answered by one tap: with `quick`, the tap sends the answer. */
const ONE_TAP = ["single_choice", "true_false"];
const WRONG_SHOWN_MS = 2500;

// The server deals and grades one question at a time, so the homework player gets a practice quiz of this round only.
const ROUND_QUIZ: Quiz = {
  id: "game-round", title: "", subtitle: "", version: "", description: "",
  themeId: defaultQuizTheme.id, theme: defaultQuizTheme.theme, sections: [],
  settings: { mode: "training", passPercent: 0, shuffleQuestions: false, shuffleChoices: false, revealFeedbackPerStep: true },
};
const ROUND_ATTEMPT: Attempt = {
  id: ROUND_QUIZ.id, quizId: ROUND_QUIZ.id, submittedCount: 0, totalQuestions: 0, totalScore: 0, maxScore: 0, percent: 0, passed: false, answers: {},
};
const NO_COUNTDOWN = { active: false, deadlineAt: null, session: null, onExpiredChange: () => {} };
const STYLES = buildPlayerStyles(true);
const nothing = () => {};
const later = async () => {};

const bringIntoView = (node: HTMLElement | null) => node?.scrollIntoView?.({ block: "nearest" });

/** Title and hint of each kind of round; every game words its own. */
export type RoundCopy<K extends string = string> = Record<K, { title: string; hint: string }>;

/** What came back for the answer; `known` is false when the teacher hides the right answer. */
export type AnswerOutcome = { correct: boolean; known: boolean; solution: string };

type QuestionCardProps<K extends string> = {
  kind: K;
  copy: RoundCopy<K>;
  total: number;
  /** Results of this round so far; its length is the number of answered questions. */
  marks: readonly boolean[];
  /** With the right answers filled in once `outcome` is there. */
  question: Question;
  outcome: AnswerOutcome | null;
  /** Nothing can be sent now: offline, paused or waiting for the server. */
  locked: boolean;
  onSubmit: (answer: AnswerPayload) => void;
  onNext: () => void;
  /** Game pace: one tap sends a one-choice answer, and a wrong answer moves on by itself after a short look. */
  quick?: boolean;
};

/**
 * One question of a round in the homework player itself (practice mode: "Kết quả", then "Câu tiếp"), large and centred
 * over the blurred game. Only the wiring to the game server is here. Mount with a key per question.
 */
export function QuestionCard<K extends string>({ kind, copy: roundCopy, total, marks, question, outcome, locked, onSubmit, onNext, quick = false }: QuestionCardProps<K>) {
  const [value, setValue] = useState<AnswerPayload>(() => createInitialAnswer(question));
  const isMobile = useIsMobile();
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const submitted = outcome !== null;
  const closed = locked || submitted;
  const submitting = locked && !submitted;
  const complete = isAnswerComplete(question, value);
  const index = Math.min(marks.length - Number(submitted), total - 1);
  const isLast = index === total - 1;

  const change = (next: AnswerPayload) => {
    if (closed) return;
    setValue(next);
    if (quick && ONE_TAP.includes(question.kind) && isAnswerComplete(question, next)) onSubmit(normalizeAnswerForSubmission(question, next));
  };
  const wrong = outcome !== null && !outcome.correct;
  useEffect(() => {
    // Not while the teacher holds the game: the server would drop it and the card would stay for good.
    if (!quick || !wrong || locked) return;
    const timer = setTimeout(onNext, WRONG_SHOWN_MS);
    return () => clearTimeout(timer);
  }, [quick, wrong, locked, onNext]);
  const check = async () => {
    if (!closed && complete) onSubmit(normalizeAnswerForSubmission(question, value));
  };
  /** The player asks for a position; a round only goes forward, one question at a time. */
  const move = (update: number | ((index: number) => number)) => {
    if (submitted && (typeof update === "number" ? update : update(index)) > index) onNext();
  };

  usePlayerKeyboard({
    allQuestionsAnswered: false, attemptExpired: false, attemptCompleted: false, reviewingSubmittedAttempt: false,
    beginAttempt: later, finalizeAttempt: later, requestSubmit: nothing,
    currentAnswerComplete: complete, currentQuestionSubmitted: submitted,
    isTestingMode: false, isTrainingMode: true, loadStatus: "ready", started: true,
    onPickOption: (option) => {
      const next = pickChoiceAnswer(question, value, option);
      if (next) change(next);
    },
    // One more than there are: the right arrow also leaves the last question, back to the game.
    questionsLength: total + 1,
    submitCurrentTrainingQuestion: check, submitDialogMode: null, submitFailed: false, submitting, setCurrentIndex: move,
  });

  // Moves the keyboard into the player: to the text field of a typed answer, otherwise to the player itself.
  const focusOnMount = (node: HTMLElement | null) => {
    // An alert over the game is being answered: it keeps the keyboard.
    if (document.querySelector('[role="alertdialog"]')) return;
    const field = TYPED.includes(question.kind) ? node?.querySelector<HTMLElement>("input, textarea") : null;
    (field ?? node)?.focus();
  };
  const [focusOnce] = useState(() => focusOnMount);

  const copy = roundCopy[kind];
  const result = outcome ? { ...scoreQuestion(question, value), correct: outcome.correct, message: outcome.solution } : null;
  const shown = Boolean(outcome && (outcome.known || outcome.correct));
  const done = new Set(Array.from(marks, (_, mark) => mark));
  const cells = buildTakingCells(total, done, new Set(), index, new Map(marks.map((right, mark) => [mark, right ? "correct" : "wrong"])));

  const body = (
    <>
      <QuestionRenderer question={question} value={value} onChange={change} submitted={closed} reviewMode={shown} result={result} />
      {shown && question.kind === "hotspot" ? <AnswerKeyCard question={question} /> : null}
      {result ? <Box ref={bringIntoView}><PracticeFeedbackPanel result={result} /></Box> : null}
    </>
  );
  const shared = {
    embedded: true, attemptCompleted: false, canvasStyle: STYLES.canvasStyle, cells, currentAnswerComplete: complete,
    footerMessage: submitted ? "" : quick && ONE_TAP.includes(question.kind) ? "Chạm vào đáp án để trả lời." : "Trả lời rồi bấm Kết quả để xem đúng sai.",
    isFirstQuestion: true, isLastQuestion: isLast, isTestingMode: false, isTrainingMode: true,
    questions: Array.from({ length: total }, () => question), reviewingSubmittedAttempt: false, saveIndicator: null,
    submitFailed: false, submitting, onJumpToQuestion: nothing,
  } satisfies Partial<ComponentProps<typeof PlayerDesktopLayout>>;

  return (
    <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", bgcolor: "rgba(12,20,44,.45)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}>
      <Box
        ref={focusOnce} tabIndex={-1} role="dialog" aria-modal="true" aria-label={copy.title}
        sx={{
          width: isMobile ? "100%" : "min(1600px, 94%)", height: isMobile ? "100%" : "92%", overflow: isMobile ? "auto" : "hidden",
          borderRadius: isMobile ? 0 : `${tk.radius.shell}px`, boxShadow: tk.shadow.float, bgcolor: tk.color.surface,
          outline: "none", touchAction: "auto", userSelect: "text", WebkitUserSelect: "text",
        }}
      >
        <QuizThemeSurface quiz={ROUND_QUIZ} className="quiz-player-shell" style={isMobile ? undefined : { height: "100%" }}>
          {isMobile ? (
            <MobilePlayerShell
              {...shared} {...STYLES} allQuestionsAnswered={false} answeredCount={marks.length} currentQuestionSubmitted={submitted}
              isBookmarked={false} question={question} quiz={{ ...ROUND_QUIZ, title: `${copy.title} · ${copy.hint}` }} started body={body}
              onNext={onNext} onPrev={nothing} onRequestSubmit={onNext} onStart={nothing} onSubmitCurrentQuestion={() => void check()} onToggleBookmark={nothing}
            />
          ) : (
            <PlayerDesktopLayout
              {...shared} countdownProps={NO_COUNTDOWN} currentIndex={index} isCurrentQuestionBookmarked={false} lastResult={result}
              questionBody={body} questionBodyRef={bodyRef} quizTitle={copy.title} quizMeta={copy.hint}
              readyAttempt={ROUND_ATTEMPT} readyQuestion={question} resultDisplay={defaultResultDisplay} submitted={submitted}
              handleRequestSubmit={onNext} handleReviewQuiz={nothing} handleToggleBookmark={later} onBackToList={nothing}
              setCurrentIndex={move} submitCurrentTrainingQuestion={check}
            />
          )}
        </QuizThemeSurface>
      </Box>
    </Box>
  );
}
