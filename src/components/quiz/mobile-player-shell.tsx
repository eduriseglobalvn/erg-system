import FlagRoundedIcon from "@mui/icons-material/FlagRounded";
import OutlinedFlagRoundedIcon from "@mui/icons-material/OutlinedFlagRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { useState, type CSSProperties, type ReactNode } from "react";

import { MobilePlayerFooter } from "@/components/quiz/mobile-player-footer";
import { MobilePlayerIntro } from "@/components/quiz/mobile-player-intro";
import { MobileQuestionSheet } from "@/components/quiz/mobile-player-question-sheet";
import type { QuizWelcomeMeta } from "@/components/quiz/quiz-welcome-screen";
import type { QuestionCell } from "@/components/quiz/question-navigator";
import type { Question, QuestionKind, Quiz } from "@/domain/quiz/types";
import type { QuizSeasonScene } from "@/domain/seasonal/quiz-season";
import { ergEnterpriseTokens as tk } from "@/themes/erg-enterprise-tokens";

type MobilePlayerShellProps = {
  /** A round of questions over a game: no flags. */
  embedded?: boolean;
  allQuestionsAnswered: boolean;
  answeredCount: number;
  attemptCompleted: boolean;
  cells: QuestionCell[];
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
  question: Question;
  questions: Question[];
  quiz: Quiz;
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
  onReview?: () => void;
  onStart: () => void;
  onSubmitCurrentQuestion: () => void;
  onToggleBookmark: () => void;
  body: ReactNode;
  resultBody?: ReactNode;
  restoredDraft?: boolean;
  welcomeMeta?: QuizWelcomeMeta;
  /** Christmas slots; all absent means the plain player. */
  season?: QuizSeasonScene;
  rail?: (line: ReactNode) => ReactNode;
};

const KIND_LABEL: Record<QuestionKind, string> = {
  single_choice: "Một đáp án",
  multiple_response: "Nhiều đáp án",
  true_false: "Đúng / Sai",
  short_answer: "Trả lời ngắn",
  numeric: "Đáp số",
  matching: "Ghép cặp",
  sequence: "Sắp xếp thứ tự",
  fill_blank: "Điền chỗ trống",
  inline_choice: "Chọn trong câu",
  select_from_lists: "Chọn từ danh sách",
  drag_words: "Kéo từ vào câu",
  hotspot: "Điểm nóng",
  drag_drop: "Phân loại",
  likert_scale: "Thang đánh giá",
  judgement_matrix: "Nhận định",
  essay: "Tự luận",
};

export function MobilePlayerShell(props: MobilePlayerShellProps) {
  const {
    answeredCount, attemptCompleted, cells, isBookmarked, isTrainingMode, playerCardStyle, question, questions, quiz,
    reviewingSubmittedAttempt, started, timer, saveIndicator, onJumpToQuestion, onRequestSubmit, onToggleBookmark, body, resultBody,
  } = props;
  const [listOpen, setListOpen] = useState(false);
  if (!started) {
    return (
      <MobilePlayerIntro playerCardStyle={playerCardStyle} questions={questions} quiz={quiz} answeredCount={answeredCount} restoredDraft={props.restoredDraft} welcomeMeta={props.welcomeMeta} onStart={props.onStart} season={props.season} />
    );
  }

  const showResult = attemptCompleted && !reviewingSubmittedAttempt;
  const current = cells.find((cell) => cell.state === "current" || cell.current)?.index ?? 0;
  const showTimer = !attemptCompleted && timer;
  const line = (
    <Box aria-hidden sx={{ bgcolor: tk.color.divider, height: 4 }}>
      <Box sx={{ bgcolor: `var(--quiz-accent, ${tk.color.primary})`, borderRadius: "0 2px 2px 0", height: "100%", width: `${((current + 1) / Math.max(cells.length, 1)) * 100}%` }} />
    </Box>
  );
  return (
    <Box sx={{ display: { md: "none" } }}>
      <Box component="section" sx={{ ...playerCardStyle, borderColor: "transparent", minHeight: "calc(100svh - 2 * var(--pad, 0px) - var(--dock, 0px))", pb: "calc(112px + env(safe-area-inset-bottom, 0px) - var(--dock, 0px))" }}>
        <Box sx={{ bgcolor: tk.color.surface, position: "sticky", top: 0, zIndex: 30 }}>
          {/* One flex row: the title takes what is left (minWidth 0), so a long name truncates instead of widening the page. */}
          <Box sx={{ alignItems: "center", display: "flex", gap: 1, minHeight: 56, pb: 1, pt: 1.5, px: 1.5 }}>
            {showResult ? null : (
              <Box sx={{ flexShrink: 0 }}>
                <MobileQuestionSheet
                  cells={cells}
                  open={listOpen}
                  onOpenChange={setListOpen}
                  onJumpToQuestion={onJumpToQuestion}
                  onRequestSubmit={isTrainingMode || attemptCompleted ? undefined : onRequestSubmit}
                />
              </Box>
            )}
            <Typography noWrap sx={{ color: tk.color.textMuted, flex: 1, minWidth: 0 }} variant="caption">{quiz.title}</Typography>
            {/* PlayerTimerText is already a pill with its own icon; no second wrapper. */}
            {showTimer ? <Box sx={{ display: "flex", flexShrink: 0 }}>{timer}</Box> : null}
          </Box>
          {showResult ? null : props.rail ? props.rail(line) : line}
        </Box>

        <Box sx={{ mx: "auto", maxWidth: 448, pt: 2, px: 2 }}>
          {showResult ? (
            <Box sx={{ bgcolor: tk.color.surface, border: `1px solid ${tk.color.border}`, borderRadius: `${tk.radius.card}px`, px: 2, py: 2.5 }}>{resultBody}</Box>
          ) : (
            // minmax(0, …): an auto track keeps the widest first-paint width (the matching board before it measures) and pushes the page sideways.
            <Box sx={{ display: "grid", gap: 1.75, gridTemplateColumns: "minmax(0, 1fr)" }}>
              <Box sx={{ alignItems: "center", color: tk.color.textMuted, display: "flex", gap: 1, minHeight: 44 }}>
                <Box component="span" sx={{ bgcolor: tk.statusTint.info.bg, borderRadius: `${tk.radius.xs}px`, color: tk.statusTint.info.color, flexShrink: 0, fontWeight: "fontWeightBold", px: 0.875, py: 0.25, typography: "caption" }}>
                  {KIND_LABEL[question.kind] ?? question.kind}
                </Box>
                {question.points ? <Typography sx={{ flexShrink: 0, fontWeight: "fontWeightBold" }} variant="caption">{`${String(question.points).replace(".", ",")} điểm`}</Typography> : null}
                <Box sx={{ flex: 1 }} />
                {saveIndicator ? <Box sx={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{saveIndicator}</Box> : null}
                {props.embedded ? null : <Button
                  aria-label={isBookmarked ? "Bỏ đánh dấu câu hỏi" : "Đánh dấu câu hỏi"}
                  aria-pressed={isBookmarked}
                  size="small"
                  startIcon={isBookmarked ? <FlagRoundedIcon /> : <OutlinedFlagRoundedIcon />}
                  sx={{ color: isBookmarked ? tk.color.warning : `var(--quiz-accent, ${tk.color.primary})`, flexShrink: 0, minHeight: 44, px: 1.25 }}
                  type="button"
                  variant="text"
                  onClick={onToggleBookmark}
                >
                  {isBookmarked ? "Đã đánh dấu" : "Đánh dấu"}
                </Button>}
              </Box>
              <Box>
                <Typography className="quiz-player-question-title" component="p" sx={{ color: tk.color.text, lineHeight: 1.5, overflowWrap: "anywhere" }} variant="h3">{question.title}</Typography>
                {question.instructions ? <Typography sx={{ color: tk.color.textMuted, mt: 0.5 }} variant="body2">{question.instructions}</Typography> : null}
              </Box>
              <Box sx={{ display: "grid", gap: 1.5 }}>{body}</Box>
            </Box>
          )}
        </Box>

        <MobilePlayerFooter
          answeredCount={answeredCount} attemptCompleted={attemptCompleted} currentAnswerComplete={props.currentAnswerComplete}
          currentQuestionSubmitted={props.currentQuestionSubmitted} isFirstQuestion={props.isFirstQuestion}
          isLastQuestion={props.isLastQuestion} isTrainingMode={isTrainingMode} total={questions.length}
          reviewingSubmittedAttempt={reviewingSubmittedAttempt} submitFailed={props.submitFailed} submitting={props.submitting}
          onNext={props.onNext} onOpenList={() => setListOpen(true)} onPrev={props.onPrev} onRequestSubmit={onRequestSubmit} onReview={props.onReview}
          onSubmitCurrentQuestion={props.onSubmitCurrentQuestion}
        />
      </Box>
    </Box>
  );
}
