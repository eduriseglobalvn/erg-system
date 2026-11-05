import type { ComponentProps, CSSProperties, ReactNode, RefObject } from "react";
import FlagIcon from "@mui/icons-material/Flag";
import OutlinedFlagIcon from "@mui/icons-material/OutlinedFlag";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import { alpha } from "@mui/material/styles";

import { PlayerCountdown } from "@/components/quiz/player-countdown";
import { FinalResultScreen } from "@/components/quiz/final-result-screen";
import { QuestionFeedbackPanel } from "@/components/quiz/player-shell-parts";
import { PlayerTimerText } from "@/components/quiz/player-status";
import { PlayerDesktopFooter } from "@/components/quiz/player-shell-runtime/player-desktop-footer";
import type { AnswerRecord, Attempt, Question, QuizResultDisplay } from "@/domain/quiz/types";

export type PlayerDesktopLayoutProps = {
  accentButtonStyle: CSSProperties;
  allQuestionsAnswered: boolean;
  answeredCount: number;
  attemptCompleted: boolean;
  canvasStyle: CSSProperties;
  countdownProps: Omit<ComponentProps<typeof PlayerCountdown>, "children">;
  currentAnswerComplete: boolean;
  currentIndex: number;
  footerMessage: string;
  isCurrentQuestionBookmarked: boolean;
  isFirstQuestion: boolean;
  isLastQuestion: boolean;
  isTestingMode: boolean;
  isTrainingMode: boolean;
  lastResult: AnswerRecord["result"] | null;
  modeBadgeStyle: CSSProperties;
  playerCardStyle: CSSProperties;
  questionBody: ReactNode;
  questionBodyRef: RefObject<HTMLDivElement | null>;
  questions: Question[];
  readyAttempt: Attempt;
  readyQuestion: Question;
  resultDisplay: QuizResultDisplay;
  reviewingSubmittedAttempt: boolean;
  saveIndicator: ReactNode;
  secondaryButtonStyle: CSSProperties;
  submitFailed: boolean;
  submitted: boolean;
  submitting: boolean;
  handleRequestSubmit: () => void;
  handleReviewQuiz: () => void;
  onBackToList: () => void;
  onRetry?: () => void;
  handleToggleBookmark: () => Promise<void>;
  setCurrentIndex: (update: (value: number) => number) => void;
  submitCurrentTrainingQuestion: () => Promise<void>;
};

export function PlayerDesktopLayout({
  accentButtonStyle,
  allQuestionsAnswered,
  answeredCount,
  attemptCompleted,
  canvasStyle,
  countdownProps,
  currentAnswerComplete,
  currentIndex,
  footerMessage,
  isCurrentQuestionBookmarked,
  isFirstQuestion,
  isLastQuestion,
  isTestingMode,
  isTrainingMode,
  lastResult,
  modeBadgeStyle,
  playerCardStyle,
  questionBody,
  questionBodyRef,
  questions,
  readyAttempt,
  readyQuestion,
  resultDisplay,
  reviewingSubmittedAttempt,
  saveIndicator,
  secondaryButtonStyle,
  submitFailed,
  submitted,
  submitting,
  handleRequestSubmit,
  handleReviewQuiz,
  onBackToList,
  onRetry,
  handleToggleBookmark,
  setCurrentIndex,
  submitCurrentTrainingQuestion,
}: PlayerDesktopLayoutProps) {
  return (
        <Box
          component="section"
          sx={{
            bgcolor: "background.paper",
            border: 1,
            borderColor: "divider",
            borderRadius: 2,
            display: "flex",
            flexDirection: "column",
            height: { lg: "calc(100vh - 3.75rem)" },
            minWidth: 0,
            p: { xs: 0.75, sm: 1 },
          }}
          style={playerCardStyle}
        >
          <Box sx={{ alignItems: "center", color: "text.secondary", display: "flex", gap: 1, justifyContent: "space-between", minHeight: 32, pb: 0.75, px: { xs: 0.5, sm: 1 }, typography: "caption" }}>
            <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
              <span>{`Câu ${currentIndex + 1} / ${questions.length}`}</span>
              <Box component="span" sx={{ color: "text.disabled", display: { xs: "none", sm: "inline" } }}>|</Box>
              <Box component="span" sx={{ color: "text.secondary", fontWeight: "fontWeightBold" }}>
                {allQuestionsAnswered ? "Đã hoàn tất" : `${answeredCount}/${questions.length} đã trả lời`}
              </Box>
            </Box>
            <Box sx={{ alignItems: "center", display: "flex", gap: 1 }}>
              <IconButton
                aria-label={isCurrentQuestionBookmarked ? "Bỏ đánh dấu câu hỏi" : "Đánh dấu câu hỏi"}
                size="small"
                sx={(theme) => ({
                  bgcolor: isCurrentQuestionBookmarked ? alpha(theme.palette.error.main, 0.12) : "background.paper",
                  border: 1,
                  borderColor: isCurrentQuestionBookmarked ? alpha(theme.palette.error.main, 0.2) : "divider",
                  borderRadius: 1,
                  color: isCurrentQuestionBookmarked ? "error.main" : "text.secondary",
                  height: 32,
                  width: 32,
                })}
                onClick={() => void handleToggleBookmark()}
              >
                {isCurrentQuestionBookmarked ? <FlagIcon fontSize="small" /> : <OutlinedFlagIcon fontSize="small" />}
              </IconButton>
              {saveIndicator}
              <Box component="span" sx={{ borderRadius: 1, fontWeight: "fontWeightBold", px: 1.25, py: 0.5, typography: "caption" }} style={modeBadgeStyle}>
                {isTrainingMode ? "Luyện tập" : "Kiểm tra"}
              </Box>
              {isTestingMode ? (
                <PlayerCountdown {...countdownProps}>{(seconds) => <PlayerTimerText seconds={seconds} />}</PlayerCountdown>
              ) : null}
            </Box>
          </Box>

          <Box
            sx={{
              bgcolor: "background.paper",
              border: 1,
              borderRadius: 2,
              display: { lg: "flex" },
              flex: 1,
              flexDirection: { lg: "column" },
              minHeight: { xs: 560, lg: 0 },
              minWidth: 0,
              overflow: "hidden",
              p: { xs: 1.5, sm: 2 },
              position: "relative",
            }}
            style={canvasStyle}
          >
            <Box sx={{ borderBottom: 1, borderColor: "divider", pb: 1.5, position: "relative", zIndex: 10 }}>
              <Box className="quiz-player-question-title" component="h2" sx={{ color: "text.primary", fontSize: "var(--quiz-question-title-size)", lineHeight: 1.375, m: 0 }}>
                {attemptCompleted && !reviewingSubmittedAttempt ? resultDisplay[readyAttempt.passed ? "passMessage" : "failMessage"] : readyQuestion.title}
              </Box>
            </Box>

            <Box
              ref={questionBodyRef}
              className="quiz-player-question-body"
              sx={{
                flex: { lg: 1 },
                minHeight: { xs: 460, lg: 0 },
                overflow: "auto",
                pb: 18,
                pl: { xs: 2, sm: 3.5 },
                pr: { xs: 2, sm: 16 },
                pt: { xs: 2.5, sm: 3 },
                position: "relative",
                zIndex: 10,
              }}
            >
              {attemptCompleted && !reviewingSubmittedAttempt ? (
                <FinalResultScreen
                  attempt={readyAttempt}
                  questions={questions}
                  resultDisplay={resultDisplay}
                  onReview={handleReviewQuiz}
                  onReviewQuestion={(index) => { handleReviewQuiz(); setCurrentIndex(() => index); }}
                  onRetry={onRetry}
                  onBackToList={onBackToList}
                />
              ) : null}

              {attemptCompleted && !reviewingSubmittedAttempt ? null : (
                <>{questionBody}</>
              )}
            </Box>

            {lastResult && !(attemptCompleted && !reviewingSubmittedAttempt) ? (
              <Box sx={{ bottom: 20, display: "flex", justifyContent: "center", left: { xs: 16, sm: 32 }, pointerEvents: "none", position: "absolute", px: 1.5, right: { xs: 16, sm: 32 }, zIndex: 30 }}>
                <QuestionFeedbackPanel result={lastResult} floating />
              </Box>
            ) : null}
          </Box>

          <PlayerDesktopFooter
            accentButtonStyle={accentButtonStyle} attemptCompleted={attemptCompleted} currentAnswerComplete={currentAnswerComplete}
            footerMessage={footerMessage} isFirstQuestion={isFirstQuestion} isLastQuestion={isLastQuestion}
            isTrainingMode={isTrainingMode} modeBadgeStyle={modeBadgeStyle} questions={questions} resultDisplay={resultDisplay}
            reviewingSubmittedAttempt={reviewingSubmittedAttempt} secondaryButtonStyle={secondaryButtonStyle}
            submitFailed={submitFailed} submitted={submitted} submitting={submitting} handleRequestSubmit={handleRequestSubmit}
            handleReviewQuiz={handleReviewQuiz} setCurrentIndex={setCurrentIndex} submitCurrentTrainingQuestion={submitCurrentTrainingQuestion}
          />
        </Box>
  );
}
