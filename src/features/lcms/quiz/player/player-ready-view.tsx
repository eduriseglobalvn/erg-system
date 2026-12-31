import { useEffect, useRef } from "react";

import { PlayerCountdown } from "@/components/quiz/player-countdown";
import { MobilePlayerShell } from "@/components/quiz/mobile-player-shell";
import { FinalResultScreen } from "@/components/quiz/final-result-screen";
import { PlayerSaveIndicator, PlayerTimerText } from "@/components/quiz/player-status";
import { QuizTierFrame } from "@/components/quiz/quiz-tier-frame";
import { QuizThemeSurface } from "@/components/quiz/quiz-theme-surface";
import { QuizWelcomeScreen } from "@/components/quiz/quiz-welcome-screen";
import { PlayerWebPage } from "@/components/quiz/player-web-frame";
import { buildSubmitSummary } from "@/components/quiz/submit-summary";
import { LiveSubmitDialog, PlayerQuestionBody, PlayerReviewView } from "./player-ready-parts";
import { defaultResultDisplay } from "@/components/quiz/player-shell-runtime-model";
import { PlayerDesktopLayout } from "@/components/quiz/player-shell-runtime/player-desktop-layout";
import { buildFooterMessage, buildTakingCells, pickChoiceAnswer } from "@/components/quiz/player-shell-runtime/player-shell-runtime-helpers";
import { buildPlayerStyles } from "@/components/quiz/player-shell-runtime/player-shell-styles";
import { TimeUpOverlay } from "@/components/quiz/time-up-overlay";
import { gradedCellStates } from "@/components/quiz/review/review-model";
import { canGradeLocally, isAnswerComplete } from "@/domain/quiz/quiz";
import { QuizPetResult } from "@/features/elearning/student-pet/components/pet-growth";
import { QuizPet } from "@/features/elearning/student-pet/components/quiz-pet";
import type { AnswerPayload, QuizResultDisplay } from "@/domain/quiz/types";
import type { PlayerShellProps } from "./player-shell-props";
import { usePlayerReadyHandlers, type PlayerReady } from "./use-player-ready-handlers";
import { usePlayerSeason } from "./use-player-season";
import type { PlayerRuntime } from "./use-player-runtime";
import { isSelfPracticeRun, QuizRankChip, QuizRankResult, quizRankTarget, QuizSelfPracticeXpNote, useQuizFrameTier } from "./quiz-rank-xp";

export function PlayerReadyView({
  rt,
  ready,
  portableOffline = false,
  welcomeMeta,
  renderResultActions,
  onExit,
  onAnswer,
  season,
}: Pick<PlayerShellProps, "season" | "portableOffline" | "welcomeMeta" | "renderResultActions" | "onExit" | "onAnswer"> & {
  rt: PlayerRuntime;
  ready: PlayerReady;
}) {
  const {
    activeSession, allQuestionsAnswered, attemptCompleted, currentAnswerComplete, currentIndex, deadlineAt, draftAnswer,
    draftSync, drafts, isFirstQuestion, isLastQuestion, isMobile, localRetryIndices, isTestingMode, isTrainingMode, lastResult, loadState, network,
    questionBodyRef, questions, retryTimeUpSubmit, reviewingAttempt, reviewingSubmittedAttempt,
    setCurrentIndex, setSubmitDialogMode, setTimeUp, shortcutsRef, started,
    submitCurrentTrainingQuestion, submitDialogMode, submitError, submitFailed, submitted, submitting, timeUpPhase,
  } = rt;
  const readyQuiz = ready.quiz;
  const readyAttempt = ready.attempt;
  const readyPackage = ready.quizPackage;
  const readyQuestion = ready.question;
  const readySession = ready.session;
  const {
    handleBackToList, handleFinalizeAttempt, handleJumpToQuestion, handleRequestSubmit,
    handleReviewQuestion, handleReviewQuiz, handleStartQuiz, handleToggleBookmark, handleDraftChange, retryHandler, reviewDetailFirst,
  } = usePlayerReadyHandlers(rt, ready, onExit);
  const goToInputRef = useRef<HTMLInputElement | null>(null);
  const frameTier = useQuizFrameTier(rt, portableOffline);
  const draftChange = (next: AnswerPayload) => {
    onAnswer?.(readyQuestion.id);
    handleDraftChange(next);
  };
  // Same gates as the on-screen option: a checked practice question or a finished attempt is read-only.
  useEffect(() => {
    // The local retry has its own on-screen controls; runtime keys (F writes a bookmark) stay off.
    if (localRetryIndices) {
      shortcutsRef.current = {};
      return;
    }
    shortcutsRef.current = {
      pickOption: (index) => {
        if (submitted || attemptCompleted || reviewingSubmittedAttempt) return;
        const next = pickChoiceAnswer(readyQuestion, draftAnswer, index);
        if (next) draftChange(next);
      },
      toggleFlag: () => void handleToggleBookmark(),
      focusGoTo: () => goToInputRef.current?.focus(),
    };
  });
  // Keyless test without per-question server results: no right/wrong (BUG-070, BUG-074).
  const serverResults = Boolean(readySession.serverResults);
  const hasRealResults = serverResults || (canGradeLocally(questions) && !readyAttempt.resultsUnknown);
  const resultDisplay: QuizResultDisplay = { ...defaultResultDisplay, ...(readyQuiz.result ?? {}) };
  // Keyless package: local grading would show wrong data, so review needs the server's per-question results.
  resultDisplay.showReviewButton &&= hasRealResults;
  const restoredDraft = loadState.status === "ready" && loadState.restored;
  const bookmarkedQuestionIds = readySession.bookmarkedQuestionIds;
  const isCurrentQuestionBookmarked = bookmarkedQuestionIds.includes(readyQuestion.id);
  const answeredIndexes = new Set(questions.flatMap((question, index) => (isAnswerComplete(question, drafts[question.id]) ? [index] : [])));
  const flaggedIndexes = new Set(questions.flatMap((question, index) => (bookmarkedQuestionIds.includes(question.id) ? [index] : [])));
  const answeredCount = answeredIndexes.size;
  // -1 before the quiz starts: no question is current on the welcome page.
  // Practice shows right/wrong as soon as a question is checked; a test only once it is handed in.
  const graded = isTrainingMode || attemptCompleted ? (readyAttempt.resultsUnknown ? undefined : gradedCellStates(questions, readyAttempt, serverResults)) : undefined;
  const cells = buildTakingCells(questions.length, answeredIndexes, flaggedIndexes, started ? currentIndex : -1, graded);
  // After hand-in the grid sits next to the result: a tapped question opens it in review, not behind the result.
  // Keyless: review would show the same all-wrong local results, so a tap does nothing.
  const jumpToQuestion = attemptCompleted ? (hasRealResults ? handleReviewQuestion : () => {}) : handleJumpToQuestion;

  const { playerCardStyle, canvasStyle, headerStyle, accentButtonStyle } =
    buildPlayerStyles(isTrainingMode);
  // Web top bar: subject and mode only (attempt x/y is not in the runtime yet).
  const quizMeta = [welcomeMeta?.subjectLabel?.trim(), isTrainingMode ? "Luyện tập" : "Kiểm tra"].filter(Boolean).join(" · ");

  // deadlineAt is only set for a timed attempt: a test, or practice assigned with a time limit.
  const timed = isTestingMode || deadlineAt !== null;
  const countdownProps = {
    active: started && timed && !attemptCompleted,
    deadlineAt,
    localClock: portableOffline,
    onExpiredChange: setTimeUp,
    session: activeSession,
  };
  const countdown = timed ? (
    <PlayerCountdown {...countdownProps}>{(seconds) => <PlayerTimerText seconds={seconds} />}</PlayerCountdown>
  ) : null;


  const rankTarget = quizRankTarget(rt, portableOffline);
  const saveIndicator = <><QuizRankChip target={rankTarget} questionCount={questions.length} /><PlayerSaveIndicator online={network.online} sync={draftSync} /></>;
  const selfPractice = isSelfPracticeRun(rt, portableOffline);
  const startedAt = readySession.serverStartedAt ?? readySession.startedAt;
  const rankResult = rankTarget || selfPractice ? (
    <>
      {rankTarget ? <QuizRankResult target={rankTarget} startedAt={startedAt} /> : <QuizSelfPracticeXpNote accountId={rt.attemptScope.accountId ?? ""} attemptId={readySession.attemptId} />}
      <QuizPetResult accountId={rt.attemptScope.accountId ?? ""} assignmentId={rankTarget?.assignmentId ?? null} startedAt={startedAt} />
    </>
  ) : null;
  const footerMessage = buildFooterMessage({ reviewingAttempt, submitFailed, allQuestionsAnswered, isTrainingMode });

  const decor = usePlayerSeason(season, { answered: answeredCount, total: questions.length, handedIn: attemptCompleted, playing: started && !attemptCompleted, phone: isMobile });
  const questionBody = (
    <PlayerQuestionBody
      online={network.online} question={readyQuestion} value={draftAnswer} onChange={draftChange}
      isTrainingMode={isTrainingMode} submitted={submitted} result={lastResult} submitError={submitError}
    />
  );
  const submitDialog = submitDialogMode ? (
    <LiveSubmitDialog
      countdown={countdownProps}
      summary={buildSubmitSummary(questions.length, answeredIndexes, flaggedIndexes)}
      // The attempt limit is not part of the player runtime yet; null drops the "bạn còn n lần làm lại" clause.
      attemptsLeft={null}
      submitting={submitting}
      onJump={handleJumpToQuestion}
      onCancel={() => setSubmitDialogMode(null)}
      onConfirm={() => void handleFinalizeAttempt()}
    />
  ) : null;

  const mobileShellProps = {
    allQuestionsAnswered, answeredCount, attemptCompleted, cells, footerMessage,
    isBookmarked: isCurrentQuestionBookmarked, isFirstQuestion, isLastQuestion, isTestingMode, isTrainingMode,
    currentAnswerComplete, currentQuestionSubmitted: submitted, playerCardStyle, canvasStyle, headerStyle,
    accentButtonStyle, question: readyQuestion, questions, quiz: readyQuiz,
    reviewingSubmittedAttempt, saveIndicator, started, submitting, submitFailed, timer: countdown,
    onJumpToQuestion: jumpToQuestion, onRequestSubmit: handleRequestSubmit, onReview: resultDisplay.showReviewButton ? handleReviewQuiz : undefined,
    onStart: handleStartQuiz, body: questionBody, restoredDraft, welcomeMeta,
    season: decor.scene, rail: decor.rail,
    onNext: () => setCurrentIndex((value) => Math.min(questions.length - 1, value + 1)),
    onPrev: () => setCurrentIndex((value) => Math.max(0, value - 1)),
    onSubmitCurrentQuestion: () => void submitCurrentTrainingQuestion(),
    onToggleBookmark: () => void handleToggleBookmark(),
    resultBody: (
      <FinalResultScreen
        attempt={readyAttempt} questions={questions} resultDisplay={resultDisplay} onReview={handleReviewQuiz}
        onReviewQuestion={handleReviewQuestion} onRetry={retryHandler} onBackToList={handleBackToList}
        extraActions={renderResultActions?.({ attempt: readyAttempt, session: readySession, quizPackage: readyPackage })}
        summary={rankResult} banner={decor.arrival}
      />
    ),
  };

  if (localRetryIndices || (attemptCompleted && reviewingSubmittedAttempt)) {
    return <PlayerReviewView rt={rt} ready={ready} flagged={flaggedIndexes} meta={welcomeMeta?.subjectLabel?.trim()} detailFirst={reviewDetailFirst} />;
  }

  if (!started) {
    if (isMobile) {
      return (
        <QuizThemeSurface quiz={readyQuiz} className="quiz-player-shell">
          <MobilePlayerShell {...mobileShellProps} />
        </QuizThemeSurface>
      );
    }

    return (
      <QuizThemeSurface quiz={readyQuiz} className="quiz-player-shell" style={{ height: "100%", ...decor.pageStyle }}>
        <PlayerWebPage alignTop backLabel="Bài tập" meta={quizMeta} title={readyQuiz.title} onBack={handleBackToList} ground={decor.ground}>
          <QuizWelcomeScreen
            answeredCount={answeredCount} canvasStyle={canvasStyle} isTrainingMode={isTrainingMode}
            onStart={handleStartQuiz} playerCardStyle={playerCardStyle}
            questions={questions} quiz={readyQuiz} restoredDraft={restoredDraft} welcomeMeta={welcomeMeta} season={decor.scene}
          />
        </PlayerWebPage>
      </QuizThemeSurface>
    );
  }

  const quizPet = attemptCompleted ? null : (
    <QuizPet training={isTrainingMode} questionId={readyQuestion.id} result={lastResult} countdown={countdownProps} />
  );

  if (isMobile) {
    return (
      <QuizThemeSurface quiz={readyQuiz} className="quiz-player-shell">
        <QuizTierFrame scrolls tier={frameTier}><MobilePlayerShell {...mobileShellProps} /></QuizTierFrame>
        {quizPet}
        {submitDialog}
        <TimeUpOverlay phase={timeUpPhase} onRetry={retryTimeUpSubmit} />
      </QuizThemeSurface>
    );
  }

  return (
    <QuizThemeSurface quiz={readyQuiz} className="quiz-player-shell" style={{ height: "100%" }}>
      <QuizTierFrame tier={frameTier}>
      <PlayerDesktopLayout
        quizTitle={readyQuiz.title} quizMeta={quizMeta} onExit={handleBackToList}
        attemptCompleted={attemptCompleted} canvasStyle={canvasStyle}
        cells={cells} countdownProps={countdownProps} currentAnswerComplete={currentAnswerComplete} currentIndex={currentIndex}
        footerMessage={footerMessage} goToInputRef={goToInputRef} isCurrentQuestionBookmarked={isCurrentQuestionBookmarked}
        isFirstQuestion={isFirstQuestion} isLastQuestion={isLastQuestion} isTestingMode={isTestingMode}
        isTrainingMode={isTrainingMode} lastResult={lastResult}
        questionBody={questionBody} questionBodyRef={questionBodyRef}
        questions={questions} readyAttempt={readyAttempt} readyQuestion={readyQuestion} resultDisplay={resultDisplay} resultSummary={rankResult} resultBanner={decor.arrival} rail={decor.rail} ground={decor.ground}
        reviewingSubmittedAttempt={reviewingSubmittedAttempt} saveIndicator={saveIndicator}
        submitFailed={submitFailed} submitted={submitted}
        submitting={submitting} handleRequestSubmit={handleRequestSubmit} handleReviewQuiz={handleReviewQuiz}
        onBackToList={handleBackToList} onJumpToQuestion={jumpToQuestion} onRetry={retryHandler} handleToggleBookmark={handleToggleBookmark}
        setCurrentIndex={setCurrentIndex} submitCurrentTrainingQuestion={submitCurrentTrainingQuestion}
      />
      </QuizTierFrame>

      {quizPet}
      {submitDialog}
      <TimeUpOverlay phase={timeUpPhase} onRetry={retryTimeUpSubmit} />
    </QuizThemeSurface>
  );
}