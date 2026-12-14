import Box from "@mui/material/Box";
import LinearProgress from "@mui/material/LinearProgress";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { QuestionRenderer } from "@/components/quiz/question-renderer";
import { QuestionContentImage } from "@/components/quiz/questions/shared";
import { createInitialAnswer, isAnswerComplete, normalizeAnswerForSubmission } from "@/domain/quiz/quiz";
import type { AnswerPayload, AnswerResult, Question } from "@/domain/quiz/types";
import { classProgress, placeOf, REQUEUE_AFTER, type Climber, type ClimbState } from "@/features/games/climb/climb-model";
import { CLIMB_GAME_DISPLAY_NAME, ck } from "@/features/games/climb/climb-tokens";
import { Mountain } from "@/features/games/climb/ui/mountain";
import { ergEnterpriseTokens as tk } from "@/themes/erg-enterprise-tokens";

const card = { bgcolor: tk.color.surface, border: "1px solid", borderColor: tk.color.border, borderRadius: `${tk.radius.card}px` } as const;

type ClimbScreenProps = {
  phone: boolean;
  state: ClimbState;
  question: Question;
  /** The graded head question; null while it is still being answered. */
  result: AnswerResult | null;
  playerName: string;
  others: readonly Climber[];
  onSubmit: (answer: AnswerPayload) => void;
  onNext: () => void;
  onLeave: () => void;
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" component="div">{label}</Typography>
      <Typography variant="subtitle1" component="div">{value}</Typography>
    </Box>
  );
}

function Feedback({ correct, altitude, last }: { correct: boolean; altitude: number; last: boolean }) {
  const text = correct
    ? (last ? "Chính xác! Bạn đã lên tới đỉnh." : `Chính xác! Bạn leo lên bậc ${altitude}.`)
    : `Chưa đúng. Câu này sẽ quay lại sau ${REQUEUE_AFTER} câu nữa, bạn vẫn giữ nguyên độ cao.`;
  return (
    <Box role="status" sx={{ bgcolor: correct ? ck.color.goodSoft : ck.color.badSoft, color: correct ? ck.color.good : ck.color.bad, borderRadius: `${tk.radius.control}px`, px: 2, py: 1.5 }}>
      <Typography variant="subtitle2" component="p" color="inherit">{text}</Typography>
    </Box>
  );
}

/** The climb: the mountain with the class on it, and the question that decides the next step. */
export function ClimbScreen({ phone, state, question, result, playerName, others, onSubmit, onNext, onLeave }: ClimbScreenProps) {
  const [answer, setAnswer] = useState<AnswerPayload>(() => createInitialAnswer(question));
  const graded = state.graded;
  const altitudes = others.map((other) => other.altitude);
  const classShare = Math.round(classProgress([state.altitude, ...altitudes], state.total) * 100);
  const mood = graded ? (graded.correct ? "happy" : "oops") : "idle";
  const ready = isAnswerComplete(question, answer);

  return (
    <Box component="main" aria-label={CLIMB_GAME_DISPLAY_NAME} sx={{ minHeight: ["100vh", "100dvh"], bgcolor: ck.color.page, display: "grid", gridTemplateColumns: { xs: "1fr", md: "minmax(320px, 38%) 1fr" }, gridTemplateRows: { xs: "auto 1fr", md: "1fr" } }}>
      <Box sx={{ position: { md: "sticky" }, top: 0, height: phone ? 230 : ["100vh", "100dvh"], overflow: "hidden" }}>
        <Mountain total={state.total} me={{ name: playerName, climberId: state.climberId ?? "", altitude: state.altitude, mood }} others={others} follow={phone} />
      </Box>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2, p: { xs: 2, md: 4 }, minWidth: 0, maxWidth: 960 }}>
        <Box sx={{ ...card, p: 2, display: "grid", gap: 2, gridTemplateColumns: { xs: "repeat(3, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr)) minmax(0, 1.6fr) auto" }, alignItems: "center" }}>
          <Stat label="Độ cao" value={`${state.altitude} / ${state.total}`} />
          <Stat label="Chuỗi đúng" value={String(state.streak)} />
          <Stat label="Vị trí" value={`${placeOf(state.altitude, altitudes)} / ${others.length + 1}`} />
          <Box sx={{ gridColumn: { xs: "1 / 3", sm: "auto" } }}>
            <Typography variant="caption" color="text.secondary" component="div">Cả lớp đã leo {classShare}%</Typography>
            <LinearProgress variant="determinate" value={classShare} aria-label="Tiến độ cả lớp" sx={{ height: 8, borderRadius: `${tk.radius.chip}px`, mt: 0.5 }} />
          </Box>
          <ErgButton variant="text" color="inherit" onClick={onLeave} sx={{ justifySelf: "end" }}>Rời núi</ErgButton>
        </Box>
        <Box sx={{ ...card, p: { xs: 2, md: 3 }, display: "flex", flexDirection: "column", gap: 2.5 }}>
          <Box>
            <Typography variant="overline" color="text.secondary">Bậc {Math.min(state.total, state.altitude + (graded?.correct ? 0 : 1))} · còn {state.queue.length - (graded?.correct ? 1 : 0)} câu</Typography>
            <Typography variant="h6" component="h1">{question.title}</Typography>
          </Box>
          {question.contentImage && question.kind !== "single_choice" && question.kind !== "true_false" ? <QuestionContentImage question={question} /> : null}
          <QuestionRenderer question={question} value={answer} onChange={setAnswer} submitted={Boolean(graded)} reviewMode={Boolean(graded)} result={result} />
          {graded ? <Feedback correct={graded.correct} altitude={state.altitude} last={graded.correct && state.queue.length === 1} /> : null}
          <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
            {graded
              ? <ErgButton size="large" autoFocus onClick={onNext}>{graded.correct && state.queue.length === 1 ? "Lên đỉnh" : "Leo tiếp"}</ErgButton>
              : <ErgButton size="large" disabled={!ready} onClick={() => onSubmit(normalizeAnswerForSubmission(question, answer))}>Trả lời</ErgButton>}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
