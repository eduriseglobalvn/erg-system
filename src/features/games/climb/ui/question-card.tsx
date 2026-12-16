import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { QuestionContentImage } from "@/components/quiz/questions/shared";
import type { AnswerPayload, AnswerResult, Question } from "@/domain/quiz/types";
import { questionsIn, type RoundKind } from "@/features/games/climb/engine/climb-rounds";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";

const ROUND_COPY: Record<RoundKind, { title: string; hint: string }> = {
  START: { title: "Lấy đà", hint: "Đúng càng nhiều, máy bắn đá bắn càng cao" },
  HEARTS: { title: "Hết tim!", hint: "Đúng bao nhiêu câu, hồi bấy nhiêu tim" },
  FALL: { title: "Bạn đang rơi!", hint: "Đúng ít nhất 1 câu, máy bắn đá đưa bạn về chỗ cũ" },
  QUICK: { title: "Câu hỏi nhanh", hint: "Đúng thì được đẩy lên cao hơn" },
  PULL: { title: "Kéo bạn lên", hint: "Đúng là bạn bay lên ngay bệ của mình" },
};

/** Moves the keyboard into the card; the game keys are read from the window, so they keep working after it closes. */
const focusOnMount = (node: HTMLElement | null) => node?.focus();

type QuestionCardProps = {
  kind: RoundKind;
  /** Results of this round so far; its length is the number of answered questions. */
  marks: readonly boolean[];
  question: Question;
  /** Set once the question is graded: the answers show right and wrong until the next question. */
  result: AnswerResult | null;
  onSubmit: (answer: AnswerPayload) => void;
  /** Keys of the four answers, then the one that sends a question with several answers. */
  keys?: readonly string[];
};

export const ANSWER_KEYS = ["1", "2", "3", "4", "Enter"] as const;

/** One question of a round, for the quick kinds only: one answer, true/false, several answers. Mount with key=question. */
export function QuestionCard({ kind, marks, question, result, onSubmit, keys = ANSWER_KEYS }: QuestionCardProps) {
  const [picked, setPicked] = useState<readonly string[]>([]);
  const several = question.kind === "multiple_response";
  const choices = question.choices ?? [];
  const locked = result !== null;

  const pick = (id: string) => {
    if (locked) return;
    if (several) {
      setPicked((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));
      return;
    }
    setPicked([id]);
    onSubmit({ choiceId: id });
  };

  const submitSeveral = () => {
    if (!locked && picked.length > 0) onSubmit({ choiceIds: [...picked] });
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const choice = choices[keys.indexOf(event.key)];
      if (event.repeat) return;
      if (choice) pick(choice.id);
      // On a focused button Enter already presses that button.
      else if (several && event.key === keys[4] && !(event.key === "Enter" && event.target instanceof HTMLButtonElement)) submitSeveral();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const look = (id: string) => {
    if (result?.correctChoiceIds?.includes(id)) return { bgcolor: "success.main", color: "common.white", mark: "Đúng" };
    if (locked && picked.includes(id)) return { bgcolor: "error.main", color: "common.white", mark: "Sai" };
    if (picked.includes(id)) return { bgcolor: "primary.main", color: "common.white", mark: "" };
    return { bgcolor: "common.white", color: "text.primary", mark: "" };
  };

  return (
    <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", p: 1.5, bgcolor: "rgba(12,20,44,.35)" }}>
      <Box ref={focusOnMount} tabIndex={-1} role="dialog" aria-label={ROUND_COPY[kind].title} sx={{ ...gamePanelSx, width: "min(760px, 100%)", maxHeight: "100%", overflowY: "auto", touchAction: "pan-y", outline: "none", p: { xs: 1.5, md: 3 } }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
          <Box>
            <Typography variant="subtitle1" component="p">{ROUND_COPY[kind].title}</Typography>
            <Typography variant="caption" component="p">{ROUND_COPY[kind].hint}</Typography>
          </Box>
          <Box role="img" aria-label={`Đã đúng ${marks.filter(Boolean).length} trên ${questionsIn(kind)} câu`} sx={{ display: "flex", gap: 0.75 }}>
            {Array.from({ length: questionsIn(kind) }, (_, index) => (
              <Box key={index} sx={{ width: 18, height: 18, borderRadius: "50%", border: "2px solid", borderColor: "common.white", bgcolor: marks[index] === undefined ? "transparent" : marks[index] ? "success.main" : "error.main" }} />
            ))}
          </Box>
        </Box>

        <Typography variant="h6" component="h1" sx={{ my: { xs: 1, md: 2 } }}>{question.title}</Typography>
        {question.contentImage ? <QuestionContentImage question={question} /> : null}

        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: { xs: 1, md: 1.5 } }}>
          {choices.map((choice, index) => {
            const { mark, ...colors } = look(choice.id);
            return (
              <ButtonBase
                key={choice.id}
                aria-pressed={picked.includes(choice.id)}
                aria-disabled={locked}
                onClick={() => pick(choice.id)}
                sx={{ ...colors, minHeight: { xs: 52, md: 72 }, px: 1.5, py: 1, gap: 1.5, justifyContent: "flex-start", textAlign: "left", borderRadius: "12px", boxShadow: "inset 0 -4px 0 rgba(22,36,63,.22)", "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "warning.main", outlineOffset: "2px" } }}
              >
                <Typography component="span" variant="subtitle1" aria-hidden sx={{ opacity: 0.7 }}>{keys[index]}</Typography>
                <Typography component="span" variant="subtitle1" sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{choice.label}</Typography>
                {mark && <Typography component="span" variant="caption">{mark}</Typography>}
              </ButtonBase>
            );
          })}
        </Box>
        {several && (
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mt: 1.5 }}>
            <Typography variant="caption">Chọn tất cả đáp án đúng</Typography>
            <ErgButton disabled={locked || picked.length === 0} onClick={submitSeveral}>Trả lời{keys === ANSWER_KEYS ? "" : ` (${keys[4]})`}</ErgButton>
          </Box>
        )}
      </Box>
    </Box>
  );
}
