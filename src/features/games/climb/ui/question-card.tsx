import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { MetaTag, questionKindLabel } from "@/components/quiz/player-web-frame";
import { PracticeFeedbackPanel } from "@/components/quiz/practice-feedback-panel";
import { QuestionRenderer } from "@/components/quiz/question-renderer";
import { createInitialAnswer, isAnswerComplete, normalizeAnswerForSubmission, scoreQuestion } from "@/domain/quiz/quiz";
import type { AnswerPayload, Question } from "@/domain/quiz/types";
import type { RoundKind } from "@/features/games/climb/engine/climb-rounds";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";

const ROUND_COPY: Record<RoundKind, { title: string; hint: string }> = {
  START: { title: "Lấy đà", hint: "Đúng càng nhiều, máy bắn đá bắn càng cao" },
  HEARTS: { title: "Hết tim!", hint: "Đúng bao nhiêu câu, hồi bấy nhiêu tim" },
  FALL: { title: "Bạn đang rơi!", hint: "Đúng ít nhất 1 câu, máy bắn đá đưa bạn về chỗ cũ" },
  QUICK: { title: "Câu hỏi nhanh", hint: "Đúng thì được đẩy lên cao hơn" },
  PULL: { title: "Kéo bạn lên", hint: "Đúng là bạn bay lên ngay bệ của mình" },
};

/** One tap answers these; every other kind is sent with the button. */
const ONE_TAP = ["single_choice", "true_false"];
const TYPED = ["short_answer", "numeric", "fill_blank"];
/** The picture takes what the card has left, so the whole of it and the hint show without scrolling. */
const SHRINKING_IMAGE = { "&&": { flexShrink: 1 }, minHeight: 200, display: "flex", flexDirection: "column" } as const;

const bringIntoView = (node: HTMLElement | null) => node?.scrollIntoView({ block: "nearest" });

/** What came back for the answer; `known` is false when the teacher hides the right answer. */
export type AnswerOutcome = { correct: boolean; known: boolean; solution: string };

type QuestionCardProps = {
  kind: RoundKind;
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
};

/**
 * One question of a round, shown by the same components as in the student's homework: every kind a teacher can pick for
 * a game looks and works the way the class knows it. Mount with a key per question.
 */
export function QuestionCard({ kind, total, marks, question, outcome, locked, onSubmit, onNext }: QuestionCardProps) {
  const [value, setValue] = useState<AnswerPayload>(() => createInitialAnswer(question));
  const oneTap = ONE_TAP.includes(question.kind);
  const closed = locked || outcome !== null;
  const complete = isAnswerComplete(question, value);

  const send = (answer: AnswerPayload) => {
    if (!closed && isAnswerComplete(question, answer)) onSubmit(normalizeAnswerForSubmission(question, answer));
  };
  const change = (next: AnswerPayload) => {
    if (closed) return;
    setValue(next);
    if (oneTap) send(next);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (event.key === "Enter") {
        // On a focused button Enter already presses that button.
        if (target?.closest("button, [role=button], [role=combobox]")) return;
        if (outcome) onNext();
        else send(value);
        return;
      }
      if (target?.closest("input, textarea, select")) return;
      const choice = question.choices?.[Number(event.key) - 1];
      if (!choice) return;
      if (oneTap) change({ choiceId: choice.id });
      else if (question.kind === "multiple_response") {
        const ids = value.choiceIds ?? [];
        change({ choiceIds: ids.includes(choice.id) ? ids.filter((id) => id !== choice.id) : [...ids, choice.id] });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Moves the keyboard into the card: to the text field of a typed answer, otherwise to the card itself.
  const focusOnMount = (node: HTMLElement | null) => {
    const field = TYPED.includes(question.kind) ? node?.querySelector<HTMLElement>("input, textarea") : null;
    (field ?? node)?.focus();
  };
  const [focusOnce] = useState(() => focusOnMount);
  const result = outcome ? { ...scoreQuestion(question, value), correct: outcome.correct, message: outcome.solution } : null;
  const copy = ROUND_COPY[kind];

  return (
    <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", p: 1.5, bgcolor: "rgba(12,20,44,.35)" }}>
      <Box ref={focusOnce} tabIndex={-1} role="dialog" aria-label={copy.title} sx={{ ...gamePanelSx, width: "min(860px, 100%)", maxHeight: "100%", display: "flex", flexDirection: "column", overflow: "hidden", outline: "none", touchAction: "auto" }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, px: { xs: 2, md: 3 }, py: { xs: 1, md: 1.5 } }}>
          <Box>
            <Typography variant="subtitle1" component="p">{copy.title}</Typography>
            <Typography variant="caption" component="p">{copy.hint}</Typography>
          </Box>
          <Box role="img" aria-label={`Đã đúng ${marks.filter(Boolean).length} trên ${total} câu`} sx={{ display: "flex", gap: 0.75 }}>
            {Array.from({ length: total }, (_, index) => (
              <Box key={index} sx={{ width: 18, height: 18, borderRadius: "50%", border: "2px solid", borderColor: "common.white", bgcolor: marks[index] === undefined ? "transparent" : marks[index] ? "success.main" : "error.main" }} />
            ))}
          </Box>
        </Box>

        <Box sx={{ flex: "0 1 auto", minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", "& > *": { flexShrink: 0 }, bgcolor: "background.paper", color: "text.primary", userSelect: "text", px: { xs: 2, md: 3 }, py: { xs: 1.5, md: 2.5 } }}>
          <Box><MetaTag>{questionKindLabel(question.kind)}</MetaTag></Box>
          <Typography variant="h3" component="h1" sx={{ mt: 1, overflowWrap: "anywhere" }}>{question.title}</Typography>
          {question.instructions ? <Typography variant="body2" sx={{ mt: 0.5, color: "text.secondary" }}>{question.instructions}</Typography> : null}
          <Box sx={{ mt: { xs: 1.5, md: 2 }, ...(question.kind === "hotspot" && SHRINKING_IMAGE) }}>
            <QuestionRenderer question={question} value={value} onChange={change} submitted={closed} reviewMode={Boolean(outcome && (outcome.known || outcome.correct))} result={result} />
          </Box>
          {result && <Box ref={bringIntoView}><PracticeFeedbackPanel result={result} /></Box>}
        </Box>

        {(outcome ? !outcome.correct : !oneTap) && (
          <Box sx={{ display: "flex", justifyContent: "flex-end", px: { xs: 2, md: 3 }, py: 1 }}>
            {outcome ? <ErgButton onClick={onNext}>Tiếp tục</ErgButton> : <ErgButton disabled={closed || !complete} onClick={() => send(value)} sx={{ "&.Mui-disabled": { color: "rgba(255,255,255,.5)", bgcolor: "rgba(255,255,255,.14)" } }}>Trả lời</ErgButton>}
          </Box>
        )}
      </Box>
    </Box>
  );
}
