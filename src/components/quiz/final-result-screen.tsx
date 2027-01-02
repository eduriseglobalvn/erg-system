import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import CircularProgress from "@mui/material/CircularProgress";
import Typography from "@mui/material/Typography";
import visuallyHidden from "@mui/utils/visuallyHidden";
import type { ReactNode } from "react";

import { toQuestionResults } from "@/components/quiz/review/review-model";
import { formatDateVi, formatTimeVi } from "@/domain/formatters/format-date";
import { letterGradeFromPercent } from "@/domain/quiz/letter-grade";
import { canGradeLocally } from "@/domain/quiz/quiz";
import type { Attempt, Question, QuizResultDisplay } from "@/domain/quiz/types";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { success, error, warning, neutral } = ergEnterpriseTokens.statusTint;

/** Diameter of the score ring. */
const RING = 160;

// Scores are sums of floats (820.2299999999999): show at most 2 decimals.
const scoreFormat = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });

export type FinalResultScreenProps = {
  attempt: Attempt;
  questions: Question[];
  resultDisplay: QuizResultDisplay;
  /** "Xem lại bài làm": the runtime opens ReviewLayout. */
  onReview: () => void;
  /** Jump into review mode at a given question index. */
  onReviewQuestion: (index: number) => void;
  /** Practice mode only: omit to hide "Làm lại". */
  onRetry?: () => void;
  onBackToList: () => void;
  /** Extra buttons next to the standard ones (e.g. portable "Tải kết quả"). */
  extraActions?: ReactNode;
  /** Under the score (e.g. the rank XP this hand-in earned). */
  summary?: ReactNode;
  /** Christmas picture after the score; never drawn while the result is locked. */
  banner?: ReactNode;
};

/** Kiểm tra: the server holds the score and answers back until resultsAvailableAt (or sends no score at all). */
export function isResultLocked(attempt: Pick<Attempt, "totalScore" | "resultsAvailableAt">, now: number = Date.now()): boolean {
  return attempt.totalScore == null || (attempt.resultsAvailableAt != null && Date.parse(attempt.resultsAvailableAt) > now);
}

/** "Kết quả và đáp án sẽ có sau 14:30 20/12/2026"; null without a time. */
export function resultsOpenText(at: string | null | undefined): string | null {
  const time = formatTimeVi(at);
  return time ? `Kết quả và đáp án sẽ có sau ${time} ${formatDateVi(at)}` : null;
}

function LockedResult({ attempt, extraActions, onBackToList, summary }: Pick<FinalResultScreenProps, "attempt" | "extraActions" | "onBackToList" | "summary">) {
  return (
    <Box sx={{ display: "grid", gap: 3, mx: "auto", maxWidth: 720, px: 2, py: 3, width: "100%", justifyItems: "center", textAlign: "center" }}>
      <Box sx={{ display: "grid", gap: 1 }}>
        <Typography component="h2" variant="h5">Đã nộp bài.</Typography>
        <Typography data-testid="result-locked" color="text.secondary" variant="body2">
          {resultsOpenText(attempt.resultsAvailableAt) ?? "Kết quả sẽ hiện khi giáo viên công bố."}
        </Typography>
      </Box>
      {summary ? <Box sx={{ textAlign: "left", width: "100%" }}>{summary}</Box> : null}
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "center" }}>
        {extraActions}
        <Button variant="contained" onClick={onBackToList}>Về danh sách</Button>
      </Box>
    </Box>
  );
}

export function FinalResultScreen(props: FinalResultScreenProps) {
  return isResultLocked(props.attempt) ? <LockedResult {...props} /> : <ScoredResult {...props} />;
}

function ScoredResult({ attempt, questions, resultDisplay, onReview, onReviewQuestion, onRetry, onBackToList, extraActions, summary, banner }: FinalResultScreenProps) {
  const percent = attempt.percent ?? 0;
  // Same classification as the review screen, so counts match "Sai · n" / "Bỏ trống · n" there.
  const results = toQuestionResults(questions, attempt);
  const rows = questions.map((question, index) => {
    const r = results[index];
    const state: "correct" | "partial" | "wrong" | "pending" | "blank" | "survey" =
      r.survey && !r.skipped ? "survey" : r.pending ? "pending" : r.correct ? "correct" : r.partial ? "partial" : r.skipped ? "blank" : "wrong";
    return { question, index, state };
  });
  const correctCount = rows.filter((row) => row.state === "correct").length;
  // Partial credit counts with Sai, like the review filter.
  const wrongCount = rows.filter((row) => row.state === "wrong" || row.state === "partial").length;
  const pendingCount = rows.filter((row) => row.state === "pending").length;
  // Likert is answered but not scored: it is neither Đúng, Sai nor Chưa làm.
  const surveyCount = rows.filter((row) => row.state === "survey").length;
  // Keyless (server-authoritative) package: the submit returns only score/percent/passed, so no per-question claims.
  const gradable = canGradeLocally(questions) && !attempt.resultsUnknown;
  const showReview = gradable && resultDisplay.showReviewButton;
  const letter = letterGradeFromPercent(percent);
  const answeredCount = results.filter((r) => !r.skipped).length;
  // While answers still await a teacher, "not passed" is not final: do not tell the learner to try again.
  const resultMessage = attempt.passed ? resultDisplay.passMessage : pendingCount > 0 ? "Bài làm đã được ghi nhận, còn câu đang chờ giáo viên chấm." : resultDisplay.failMessage;

  const blankCount = rows.length - correctCount - wrongCount - pendingCount - surveyCount;
  const scoreText = `${scoreFormat.format(attempt.totalScore ?? 0)}/${scoreFormat.format(attempt.maxScore)}`;
  const tiles = [
    { label: "Đúng", tint: success, value: correctCount },
    { label: "Sai", tint: error, value: wrongCount },
    ...(pendingCount ? [{ label: "Chờ chấm", tint: warning, value: pendingCount }] : []),
    { label: "Chưa làm", tint: neutral, value: blankCount },
  ];

  return (
    <Box sx={{ alignItems: "start", display: "grid", gap: 3, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: gradable ? "minmax(0, 1fr) minmax(260px, 340px)" : "minmax(0, 1fr)" }, mx: "auto", maxWidth: gradable ? 1040 : 720, px: { xs: 0, md: 2 }, py: { xs: 0, md: 2 }, width: "100%" }}>
      <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: "minmax(0, 1fr)" }}>
        <Box sx={{ display: "grid", gap: 1, justifyItems: "center", textAlign: "center" }}>
          <Box sx={{ display: "grid", height: RING, placeItems: "center", position: "relative", width: RING }}>
            <CircularProgress aria-hidden size={RING} sx={{ color: ergEnterpriseTokens.color.divider, inset: 0, position: "absolute" }} thickness={4} value={100} variant="determinate" />
            <CircularProgress aria-hidden color={attempt.passed ? "success" : "primary"} size={RING} sx={{ inset: 0, position: "absolute", "& .MuiCircularProgress-circle": { strokeLinecap: "round" } }} thickness={4} value={Math.min(100, Math.max(0, percent))} variant="determinate" />
            <Box sx={{ px: 2 }}>
              <Typography data-testid="result-score" variant={scoreText.length > 8 ? "h6" : "h4"}>{scoreText}</Typography>
              {letter ? <Typography color="text.secondary" variant="caption">Xếp loại: {letter}</Typography> : null}
            </Box>
          </Box>
          <Typography component="h2" variant="h5">{resultMessage}</Typography>
          {gradable ? (
            <>
              <Typography sx={visuallyHidden}>{`${Math.round(percent)}% · Đúng ${correctCount} · Sai ${wrongCount}${pendingCount ? ` · Chờ chấm ${pendingCount}` : ""} · Chưa làm ${blankCount}`}</Typography>
              <Typography aria-hidden color="text.secondary" variant="body2">{`${Math.round(percent)}% số điểm`}</Typography>
            </>
          ) : <Typography color="text.secondary" variant="body2">{`${Math.round(percent)}% · Đã làm ${answeredCount}/${rows.length} câu`}</Typography>}
        </Box>

        {gradable ? (
          <Box aria-hidden sx={{ display: "grid", gap: 1, gridTemplateColumns: `repeat(${tiles.length}, minmax(0, 1fr))` }}>
            {tiles.map(({ label, tint, value }) => (
              <Box key={label} sx={{ bgcolor: tint.bg, borderRadius: `${ergEnterpriseTokens.radius.card}px`, color: tint.color, px: 0.5, py: 1.25, textAlign: "center" }}>
                <Typography sx={{ fontVariantNumeric: "tabular-nums" }} variant="h5">{value}</Typography>
                <Typography component="p" variant="caption">{label}</Typography>
              </Box>
            ))}
          </Box>
        ) : null}

        {summary}
        {banner}

        <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, flexWrap: "wrap", gap: 1, justifyContent: "center", "& > .MuiButton-root": { minHeight: 44 } }}>
          {/* One contained per page: Làm lại first, else Xem lại bài làm, else Về danh sách. */}
          {onRetry ? <Button variant="contained" onClick={onRetry}>Làm lại</Button> : null}
          {showReview ? (
            // Fixed label (P3 L08): opens ReviewLayout; the old author label ("XEM LẠI BÀI") is no longer shown.
            <Button variant={onRetry ? "outlined" : "contained"} onClick={onReview}>Xem lại bài làm</Button>
          ) : null}
          {extraActions}
          <Button variant={onRetry || showReview ? "text" : "contained"} onClick={onBackToList}>Về danh sách</Button>
        </Box>
        <Typography color="text.secondary" sx={{ textAlign: "center" }} variant="body2">{resultDisplay.thankYouMessage}</Typography>
      </Box>

      {gradable ? (
        <Box sx={{ border: 1, borderColor: "divider", borderRadius: `${ergEnterpriseTokens.radius.card}px`, p: 2 }}>
          <Typography component="h3" variant="subtitle1">Từng câu</Typography>
          <Typography color="text.secondary" variant="caption">Bấm vào câu để xem lại</Typography>
          <Box component="ol" aria-label="Kết quả từng câu" sx={{ display: "grid", gap: 0.75, gridTemplateColumns: "repeat(auto-fill, minmax(52px, 1fr))", listStyle: "none", m: 0, mt: 1.5, p: 0 }}>
            {rows.map(({ question, index, state }) => {
              const tint = state === "correct" ? success : state === "wrong" ? error : state === "partial" ? warning : neutral;
              const label = state === "correct" ? "đúng" : state === "partial" ? "đúng một phần" : state === "wrong" ? "sai" : state === "pending" ? "chờ giáo viên chấm" : state === "survey" ? "đã trả lời" : "chưa làm";
              return (
                <li key={question.id}>
                  <ButtonBase
                    aria-label={`Câu ${index + 1}: ${label}. Xem lại`}
                    data-state={state}
                    onClick={() => onReviewQuestion(index)}
                    sx={{ alignItems: "center", bgcolor: tint.bg, borderRadius: `${ergEnterpriseTokens.radius.control}px`, color: tint.color, display: "flex", gap: 0.25, justifyContent: "center", minHeight: 44, width: "100%" }}
                  >
                    {/* The mark says right or wrong without the colour. */}
                    {state === "correct" ? <CheckIcon sx={{ fontSize: ergEnterpriseTokens.size.iconSm }} /> : state === "wrong" ? <CloseIcon sx={{ fontSize: ergEnterpriseTokens.size.iconSm }} /> : null}
                    <Typography component="span" sx={{ fontVariantNumeric: "tabular-nums" }} variant="subtitle2">{index + 1}</Typography>
                  </ButtonBase>
                </li>
              );
            })}
          </Box>
        </Box>
      ) : null}
    </Box>
  );
}
