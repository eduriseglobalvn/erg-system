import type { CSSProperties } from "react";
import Box from "@mui/material/Box";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import type { Question, QuizResultDisplay } from "@/domain/quiz/types";

export type PlayerDesktopFooterProps = {
  accentButtonStyle: CSSProperties;
  attemptCompleted: boolean;
  currentAnswerComplete: boolean;
  footerMessage: string;
  isFirstQuestion: boolean;
  isLastQuestion: boolean;
  isTrainingMode: boolean;
  modeBadgeStyle: CSSProperties;
  questions: Question[];
  resultDisplay: QuizResultDisplay;
  reviewingSubmittedAttempt: boolean;
  secondaryButtonStyle: CSSProperties;
  submitFailed: boolean;
  submitted: boolean;
  submitting: boolean;
  handleRequestSubmit: () => void;
  handleReviewQuiz: () => void;
  setCurrentIndex: (update: (value: number) => number) => void;
  submitCurrentTrainingQuestion: () => Promise<void>;
};

const pillSx = { borderRadius: 9999, minHeight: 36, minWidth: 108, whiteSpace: "nowrap" } as const;

export function PlayerDesktopFooter({
  accentButtonStyle, attemptCompleted, currentAnswerComplete, footerMessage, isFirstQuestion, isLastQuestion,
  isTrainingMode, modeBadgeStyle, questions, resultDisplay, reviewingSubmittedAttempt, secondaryButtonStyle,
  submitFailed, submitted, submitting, handleRequestSubmit, handleReviewQuiz, setCurrentIndex,
  submitCurrentTrainingQuestion,
}: PlayerDesktopFooterProps) {
  // The quiz theme colours arrive as inline styles: accent for the primary (contained) action, secondary for the rest.
  const styleFor = (variant: "contained" | "outlined") => (variant === "contained" ? accentButtonStyle : secondaryButtonStyle);
  const nextVariant = isLastQuestion ? "outlined" : "contained";
  const submitVariant = isLastQuestion ? "contained" : "outlined";

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        gap: 1,
        justifyContent: { sm: "space-between" },
        alignItems: { sm: "center" },
        minHeight: 40,
        pt: 1.5,
        px: { xs: 0.5, sm: 1 },
      }}
    >
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, minWidth: 0 }}>
        <Box component="span" sx={{ borderRadius: 1, fontWeight: "fontWeightBold", px: 1.25, py: 0.5, typography: "caption" }} style={modeBadgeStyle}>
          {isTrainingMode ? "Học theo từng câu" : "Chế độ kiểm tra"}
        </Box>
        <Box
          component="span"
          sx={{ color: "text.secondary", fontWeight: "fontWeightMedium", overflow: "hidden", textOverflow: "ellipsis", typography: "caption", whiteSpace: "nowrap" }}
        >
          {footerMessage}
        </Box>
      </Box>

      {attemptCompleted && !reviewingSubmittedAttempt ? (
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, ml: "auto" }}>
          {resultDisplay.showReviewButton ? (
            <ErgButton sx={pillSx} style={accentButtonStyle} variant="contained" onClick={handleReviewQuiz}>
              {resultDisplay.reviewButtonLabel}
            </ErgButton>
          ) : null}
        </Box>
      ) : (
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, ml: "auto" }}>
          {isTrainingMode ? (
            <ErgButton
              sx={{ ...pillSx, minWidth: 132 }}
              style={accentButtonStyle}
              variant="contained"
              disabled={submitting || submitted || !currentAnswerComplete}
              onClick={() => void submitCurrentTrainingQuestion()}
            >
              {submitted ? "Đã kiểm tra" : submitting ? "Đang kiểm tra…" : "Kiểm tra đáp án"}
            </ErgButton>
          ) : (
            <>
              <ErgButton
                sx={pillSx}
                style={secondaryButtonStyle}
                variant="outlined"
                disabled={isFirstQuestion || submitting}
                onClick={() => setCurrentIndex((value) => Math.max(0, value - 1))}
              >
                Quay lại
              </ErgButton>
              <ErgButton
                sx={pillSx}
                style={styleFor(nextVariant)}
                variant={nextVariant}
                disabled={isLastQuestion || submitting}
                onClick={() => setCurrentIndex((value) => Math.min(questions.length - 1, value + 1))}
              >
                Tiếp theo
              </ErgButton>
              {!attemptCompleted ? (
                <ErgButton
                  sx={pillSx}
                  style={styleFor(submitVariant)}
                  variant={submitVariant}
                  disabled={submitting}
                  onClick={handleRequestSubmit}
                >
                  {submitting ? "Đang nộp…" : submitFailed ? "Thử nộp lại" : "Nộp bài"}
                </ErgButton>
              ) : null}
            </>
          )}
        </Box>
      )}
    </Box>
  );
}
