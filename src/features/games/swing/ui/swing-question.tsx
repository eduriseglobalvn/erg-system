import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useEffect, useEffectEvent } from "react";

import { ROUND } from "@/features/games/climb/engine/climb-rounds";
import type { SwingRound } from "@/features/games/swing/engine/swing-run";

const HINTS: Record<SwingRound, string> = {
  START: "Lấy đà · đúng càng nhiều, xuất phát càng cao",
  HEARTS: "Hết tim · đúng bao nhiêu câu, hồi bấy nhiêu tim",
  FALL: "Đang rơi · đúng ít nhất 1 câu để được đưa về chỗ cũ",
  QUICK: "Câu hỏi nhanh · đúng thì được đẩy lên cao hơn",
};

type SwingQuestionProps = {
  kind: SwingRound;
  title: string;
  choices: readonly string[];
  /** Results of this round so far. */
  marks: readonly boolean[];
  /** The choice that was picked and the right one, while the result is shown. */
  result: { picked: number; right: number } | null;
  onPick: (choice: number) => void;
};

/** One question at the bottom edge, so the climb stays in sight above it. */
export function SwingQuestion({ kind, title, choices, marks, result, onPick }: SwingQuestionProps) {
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const choice = Number(event.key) - 1;
    if (!result && !event.repeat && choice in choices) onPick(choice);
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  return (
    <Box role="dialog" aria-label={HINTS[kind]} sx={{ position: "absolute", inset: "auto 0 0 0", px: { xs: 2.5, md: 5 }, pt: { xs: 5, md: 10 }, pb: { xs: 1.75, md: 3 }, color: "common.white", background: "linear-gradient(rgba(5,14,26,0), rgba(5,14,26,.82) 28%, rgba(5,14,26,.94))" }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2 }}>
        <Typography variant="caption" component="p">{HINTS[kind]}</Typography>
        <Box role="img" aria-label={`Đã đúng ${marks.filter(Boolean).length} trên ${ROUND.questions} câu`} sx={{ display: "flex", gap: 1 }}>
          {Array.from({ length: ROUND.questions }, (_, index) => (
            <Box key={index} sx={{ width: 12, height: 12, borderRadius: "50%", border: "2px solid", borderColor: marks[index] === false ? "error.light" : "common.white", bgcolor: marks[index] ? "common.white" : "transparent" }} />
          ))}
        </Box>
      </Box>
      <Typography variant="h3" component="h1" aria-live="polite" sx={{ mt: 0.5, mb: 1.5 }}>{title}</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1.25 }}>
        {choices.map((choice, index) => {
          const right = result?.right === index;
          const wrong = result?.picked === index && !right;
          return (
            <ButtonBase
              key={choice}
              disabled={result !== null}
              onClick={() => onPick(index)}
              sx={{ justifyContent: "flex-start", gap: 1.5, minHeight: 48, px: 2, py: 1, borderRadius: 1, border: "1px solid", borderColor: right ? "success.light" : wrong ? "error.light" : "rgba(255,255,255,.45)", bgcolor: right ? "success.dark" : wrong ? "error.dark" : "rgba(5,14,26,.55)", textAlign: "left", "&:hover": { bgcolor: "rgba(255,255,255,.14)" }, "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "common.white" } }}
            >
              <Typography component="span" variant="subtitle2" sx={{ opacity: 0.7 }}>{index + 1}</Typography>
              <Typography component="span" variant="body1">{choice}</Typography>
              {right && <Typography component="span" variant="caption" sx={{ ml: "auto" }}>Đáp án đúng</Typography>}
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
}
