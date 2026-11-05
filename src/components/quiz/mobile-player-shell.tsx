import type { CSSProperties, ReactNode } from "react";
import FlagIcon from "@mui/icons-material/Flag";
import OutlinedFlagIcon from "@mui/icons-material/OutlinedFlag";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";

import { MobilePlayerFooter } from "@/components/quiz/mobile-player-footer";
import { MobilePlayerIntro } from "@/components/quiz/mobile-player-intro";
import { MobileQuestionSheet } from "@/components/quiz/mobile-player-question-sheet";
import type { Question, Quiz, QuizResultDisplay } from "@/domain/quiz/types";

type MobilePlayerShellProps = {
  allQuestionsAnswered: boolean;
  answeredCount: number;
  answeredQuestionIds: string[];
  attemptCompleted: boolean;
  bookmarkCount: number;
  bookmarkedQuestionIds: string[];
  currentIndex: number;
  footerMessage: string;
  isBookmarked: boolean;
  isFirstQuestion: boolean;
  isLastQuestion: boolean;
  isTestingMode: boolean;
  isTrainingMode: boolean;
  currentAnswerComplete: boolean;
  currentQuestionSubmitted: boolean;
  playerCardStyle: CSSProperties;
  canvasStyle: CSSProperties;
  headerStyle: CSSProperties;
  accentButtonStyle: CSSProperties;
  secondaryButtonStyle: CSSProperties;
  modeBadgeStyle: CSSProperties;
  question: Question;
  questions: Question[];
  quiz: Quiz;
  resultDisplay: QuizResultDisplay;
  reviewingSubmittedAttempt: boolean;
  started: boolean;
  submitting: boolean;
  submitFailed: boolean;
  timer?: ReactNode;
  saveIndicator?: ReactNode;
  onJumpToQuestion: (index: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onRequestSubmit: () => void;
  onReview: () => void;
  onStart: () => void;
  onSubmitCurrentQuestion: () => void;
  onToggleBookmark: () => void;
  body: ReactNode;
  resultBody?: ReactNode;
};

export function MobilePlayerShell({
  answeredCount,
  answeredQuestionIds,
  attemptCompleted,
  bookmarkCount,
  bookmarkedQuestionIds,

  currentIndex,
  isBookmarked,
  isFirstQuestion,
  isLastQuestion,
  isTestingMode,
  isTrainingMode,
  currentAnswerComplete,
  currentQuestionSubmitted,
  playerCardStyle,
  modeBadgeStyle,
  question,
  questions,
  quiz,
  resultDisplay,
  reviewingSubmittedAttempt,
  started,
  submitting,
  submitFailed,
  timer,
  saveIndicator,
  onJumpToQuestion,
  onNext,
  onPrev,
  onRequestSubmit,
  onReview,
  onStart,
  onSubmitCurrentQuestion,
  onToggleBookmark,
  body,
  resultBody,
}: MobilePlayerShellProps) {
  if (!started) {
    return (
      <MobilePlayerIntro modeBadgeStyle={modeBadgeStyle} playerCardStyle={playerCardStyle} questions={questions} quiz={quiz} onStart={onStart} />
    );
  }


  return (
    <Box sx={{ display: { xs: "block", md: "none" } }}>
      <Box
        component="section"
        sx={{ bgcolor: "background.default", minHeight: "100svh", pb: 12 }}
        style={{ ...playerCardStyle, borderColor: "transparent" }}
      >
        <Box sx={{ bgcolor: "background.paper", borderBottom: 1, borderColor: "divider", position: "sticky", top: 0, zIndex: 30 }}>
          <Box
            sx={{
              alignItems: "center",
              display: "grid",
              gap: 1,
              gridTemplateColumns: "1fr auto 1fr",
              maxWidth: 448,
              minHeight: 48,
              mx: "auto",
              px: 2,
              py: 0.5,
            }}
          >
            <Box sx={{ alignItems: "center", display: "flex", minWidth: 0 }}>{isTestingMode && !attemptCompleted ? timer : null}</Box>
            <Box sx={{ color: "text.secondary", fontWeight: "fontWeightBold", textAlign: "center", typography: "body2" }}>
              {attemptCompleted && !reviewingSubmittedAttempt ? quiz.title : `Câu ${currentIndex + 1} / ${questions.length}`}
              {saveIndicator ? <div>{saveIndicator}</div> : null}
            </Box>
            <Box sx={{ alignItems: "center", color: "text.secondary", display: "flex", gap: 0.5, justifyContent: "flex-end" }}>
              <IconButton
                aria-label={isBookmarked ? "Bỏ đánh dấu câu hỏi" : "Đánh dấu câu hỏi"}
                color="inherit"
                sx={{ height: 44, width: 44 }}
                onClick={onToggleBookmark}
              >
                {isBookmarked ? <FlagIcon fontSize="small" sx={{ color: "error.main" }} /> : <OutlinedFlagIcon fontSize="small" />}
              </IconButton>
              <MobileQuestionSheet
                answeredQuestionIds={answeredQuestionIds}
                bookmarkCount={bookmarkCount}
                bookmarkedQuestionIds={bookmarkedQuestionIds}
                currentIndex={currentIndex}
                questions={questions}
                onJumpToQuestion={onJumpToQuestion}
              />
            </Box>
          </Box>
        </Box>

        <Box sx={{ maxWidth: 448, mx: "auto", px: 2, pt: 2.5 }}>
          {attemptCompleted && !reviewingSubmittedAttempt ? (
            <Box sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 2, boxShadow: 1, px: 2, py: 2.5 }}>{resultBody}</Box>
          ) : (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                <Typography className="quiz-player-question-title" component="p" sx={{ color: "text.primary", m: 0 }} variant="h6">{question.title}</Typography>
                {question.instructions ? (
                  <Typography component="p" sx={{ color: "text.secondary", m: 0 }} variant="body2">{question.instructions}</Typography>
                ) : null}
                <Box sx={{ alignItems: "center", color: "text.secondary", display: "flex", fontWeight: "fontWeightBold", gap: 1.5, justifyContent: "space-between", typography: "caption" }}>
                  <span>{answeredCount}/{questions.length} đã trả lời</span>
                </Box>
              </Box>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>{body}</Box>
            </Box>
          )}
        </Box>

        <MobilePlayerFooter
          attemptCompleted={attemptCompleted} currentAnswerComplete={currentAnswerComplete}
          currentQuestionSubmitted={currentQuestionSubmitted} isFirstQuestion={isFirstQuestion}
          isLastQuestion={isLastQuestion} isTrainingMode={isTrainingMode} resultDisplay={resultDisplay}
          reviewingSubmittedAttempt={reviewingSubmittedAttempt} submitFailed={submitFailed} submitting={submitting}
          onNext={onNext} onPrev={onPrev} onRequestSubmit={onRequestSubmit} onReview={onReview}
          onSubmitCurrentQuestion={onSubmitCurrentQuestion}
        />
      </Box>
    </Box>
  );
}