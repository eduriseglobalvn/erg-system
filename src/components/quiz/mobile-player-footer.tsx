import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import Box from "@mui/material/Box";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import type { QuizResultDisplay } from "@/domain/quiz/types";

type Props = {
  attemptCompleted: boolean;
  currentAnswerComplete: boolean;
  currentQuestionSubmitted: boolean;
  isFirstQuestion: boolean;
  isLastQuestion: boolean;
  isTrainingMode: boolean;
  resultDisplay: QuizResultDisplay;
  reviewingSubmittedAttempt: boolean;
  submitFailed: boolean;
  submitting: boolean;
  onNext: () => void;
  onPrev: () => void;
  onRequestSubmit: () => void;
  onReview: () => void;
  onSubmitCurrentQuestion: () => void;
};

const actionSx = { minHeight: 44 } as const;

export function MobilePlayerFooter({
  attemptCompleted,
  currentAnswerComplete,
  currentQuestionSubmitted,
  isFirstQuestion,
  isLastQuestion,
  isTrainingMode,
  resultDisplay,
  reviewingSubmittedAttempt,
  submitFailed,
  submitting,
  onNext,
  onPrev,
  onRequestSubmit,
  onReview,
  onSubmitCurrentQuestion,
}: Props) {
  const showSubmitAction = !attemptCompleted;
  return (
    <Box
      sx={{
        bgcolor: "background.paper",
        borderColor: "divider",
        borderTop: 1,
        bottom: 0,
        left: 0,
        pb: "calc(env(safe-area-inset-bottom, 0px) + 0.35rem)",
        position: "fixed",
        pt: 0.75,
        px: 1.5,
        right: 0,
        zIndex: 40,
      }}
    >
      <Box sx={{ maxWidth: 448, mx: "auto" }}>
        {attemptCompleted && !reviewingSubmittedAttempt ? (
          <ErgButton fullWidth sx={actionSx} variant="contained" onClick={onReview}>
            {resultDisplay.reviewButtonLabel}
          </ErgButton>
        ) : isTrainingMode ? (
          <ErgButton
            fullWidth
            sx={actionSx}
            variant="contained"
            disabled={submitting || currentQuestionSubmitted || !currentAnswerComplete}
            onClick={onSubmitCurrentQuestion}
          >
            {currentQuestionSubmitted ? "Đã kiểm tra" : submitting ? "Đang kiểm tra…" : "Kiểm tra đáp án"}
          </ErgButton>
        ) : (
          <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: showSubmitAction ? "repeat(3, 1fr)" : "repeat(2, 1fr)" }}>
            <ErgButton
              sx={actionSx}
              variant="outlined"
              startIcon={<ChevronLeftIcon fontSize="small" />}
              disabled={isFirstQuestion || submitting}
              onClick={onPrev}
            >
              Trước
            </ErgButton>
            {/* Exactly one contained button: "Sau" until the last question, then "Nộp bài". */}
            <ErgButton
              sx={actionSx}
              variant={isLastQuestion ? "outlined" : "contained"}
              endIcon={<ChevronRightIcon fontSize="small" />}
              disabled={isLastQuestion || submitting}
              onClick={onNext}
            >
              Sau
            </ErgButton>
            {showSubmitAction ? (
              <ErgButton
                sx={actionSx}
                variant={isLastQuestion ? "contained" : "outlined"}
                disabled={submitting}
                onClick={onRequestSubmit}
              >
                {submitting ? "Đang nộp" : submitFailed ? "Thử lại" : "Nộp bài"}
              </ErgButton>
            ) : null}
          </Box>
        )}
      </Box>
    </Box>
  );
}
