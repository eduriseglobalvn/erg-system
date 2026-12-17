// DEV ONLY: /student/games/swing plays the trial climb without a room or backend.
// Reached through a dynamic import behind import.meta.env.DEV, so Phaser and the art are not in production builds.
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import ShieldIcon from "@mui/icons-material/Shield";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useEffect, useRef, useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ROUND } from "@/features/games/climb/engine/climb-rounds";
import { SAMPLE_QUESTIONS } from "@/features/games/swing/dev/sample-questions";
import { startSwing, type SwingGame } from "@/features/games/swing/engine/start-swing";
import type { Phase, SwingRound } from "@/features/games/swing/engine/swing-run";
import { SwingQuestion } from "@/features/games/swing/ui/swing-question";

/** How long the right answer stays on screen before the next question. */
const FEEDBACK_MS = { right: 700, wrong: 1800 } as const;
const NOTE_MS = 2600;

type Round = { kind: SwingRound; marks: boolean[]; picked: number | null };

const inkSx = { color: "common.white", textShadow: "0 1px 6px rgba(0,0,0,.65)" } as const;
// Above the TanStack devtools button.
const stageSx = { position: "fixed", inset: 0, zIndex: 100001, overflow: "hidden", bgcolor: "grey.900", userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none", touchAction: "none" } as const;

export default function PreviewSwing() {
  const [attempt, setAttempt] = useState(0);
  return <SwingTrial key={attempt} onAgain={() => setAttempt(attempt + 1)} />;
}

function SwingTrial({ onAgain }: { onAgain: () => void }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<SwingGame | null>(null);
  const [ready, setReady] = useState(false);
  const [height, setHeight] = useState(0);
  const [life, setLife] = useState<{ hearts: number; shield: boolean }>({ hearts: ROUND.hearts, shield: false });
  const [phase, setPhase] = useState<Phase>("question");
  const [quickIn, setQuickIn] = useState<number | null>(null);
  const [round, setRound] = useState<Round | null>(null);
  /** Questions answered so far: the sample list goes round. */
  const [asked, setAsked] = useState(0);
  const [score, setScore] = useState(0);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!stageRef.current) return undefined;
    const game = startSwing(stageRef.current, {
      onReady: () => setReady(true),
      onHeight: setHeight,
      onHearts: (hearts, shield) => setLife({ hearts, shield }),
      onRound: (kind) => setRound({ kind, marks: [], picked: null }),
      onQuickIn: setQuickIn,
      onPhase: setPhase,
      onFinish: setSeconds,
    });
    gameRef.current = game;
    return () => {
      gameRef.current = null;
      game.destroy();
    };
  }, []);

  // After the feedback: next question, or pay the round out.
  useEffect(() => {
    if (!round || round.picked === null) return undefined;
    const timer = window.setTimeout(() => {
      setAsked((count) => count + 1);
      if (round.marks.length < ROUND.questions) {
        setRound({ ...round, picked: null });
        return;
      }
      const right = round.marks.filter(Boolean).length;
      const meters = Math.floor(gameRef.current?.finishRound(right) ?? 0);
      setRound(null);
      setNote(`Đúng ${right}/${ROUND.questions} · đi tiếp từ ${meters} m${right === ROUND.questions ? " · có khiên" : ""}`);
    }, round.marks.at(-1) ? FEEDBACK_MS.right : FEEDBACK_MS.wrong);
    return () => window.clearTimeout(timer);
  }, [round]);

  useEffect(() => {
    if (!note) return undefined;
    const timer = window.setTimeout(() => setNote(null), NOTE_MS);
    return () => window.clearTimeout(timer);
  }, [note]);

  const question = SAMPLE_QUESTIONS[asked % SAMPLE_QUESTIONS.length];
  const pick = (choice: number) => {
    if (!round || round.picked !== null) return;
    const right = choice === question.right;
    if (right) setScore((count) => count + 1);
    setRound({ ...round, marks: [...round.marks, right], picked: choice });
  };
  const waiting = phase === "grab";

  return (
    <Box sx={stageSx}>
      <Box ref={stageRef} sx={{ position: "absolute", inset: 0, cursor: "crosshair", touchAction: "none" }} />

      <Box sx={{ ...inkSx, position: "absolute", inset: "0 0 auto 0", p: { xs: 1.75, md: 3 }, display: "flex", justifyContent: "space-between", alignItems: "center", pointerEvents: "none" }}>
        <Typography variant="h2" component="p" sx={{ fontVariantNumeric: "tabular-nums" }}>{height} m</Typography>
        <Box role="img" aria-label={`Còn ${life.hearts} trên ${ROUND.hearts} tim${life.shield ? ", có khiên" : ""}`} sx={{ display: "flex", alignItems: "center", gap: 1, filter: "drop-shadow(0 1px 3px rgba(0,0,0,.6))" }}>
          {life.shield && <ShieldIcon />}
          {Array.from({ length: ROUND.hearts }, (_, index) => (index < life.hearts ? <FavoriteIcon key={index} /> : <FavoriteBorderIcon key={index} />))}
        </Box>
      </Box>

      {(quickIn !== null || note) && !round && (
        <Typography role="status" variant="subtitle1" component="p" sx={{ ...inkSx, position: "absolute", left: 0, right: 0, top: { xs: 16, md: 28 }, textAlign: "center", pointerEvents: "none" }}>
          {quickIn !== null ? `Câu hỏi nhanh sau ${quickIn}` : note}
        </Typography>
      )}

      {waiting && (
        <Box sx={{ ...inkSx, position: "absolute", left: 0, right: 0, bottom: { xs: 24, md: 56 }, textAlign: "center", pointerEvents: "none" }}>
          <Typography variant="h3" component="p" sx={{ "@media (pointer: coarse)": { display: "none" } }}>Giữ chuột để bám rồi leo tiếp</Typography>
          <Typography variant="body1" component="p" sx={{ "@media (pointer: coarse)": { display: "none" } }}>Chuột trái là tay trái, chuột phải là tay phải. Bàn di chuột thì giữ phím A và D.</Typography>
          <Typography variant="h3" component="p" sx={{ display: "none", "@media (pointer: coarse)": { display: "block" } }}>Đặt ngón tay lên mỏm đá để bám</Typography>
          <Typography variant="body1" component="p" sx={{ display: "none", "@media (pointer: coarse)": { display: "block" } }}>Giữ một ngón, chạm ngón kia lên mỏm đá mới để với tới</Typography>
        </Box>
      )}

      {phase === "climb" && (
        <ButtonBase
          aria-label="Nhảy"
          onPointerDown={() => gameRef.current?.jump()}
          sx={{ ...inkSx, display: "none", "@media (pointer: coarse)": { display: "inline-flex" }, position: "absolute", left: "50%", bottom: 20, transform: "translateX(-50%)", width: 76, height: 76, borderRadius: "50%", border: "2px solid rgba(255,255,255,.75)", bgcolor: "rgba(5,14,26,.28)", touchAction: "none" }}
        >
          <Typography variant="subtitle2" component="span">Nhảy</Typography>
        </ButtonBase>
      )}

      {round && <SwingQuestion key={`${round.kind}-${question.id}-${round.marks.length - Number(round.picked !== null)}`} kind={round.kind} title={question.title} choices={question.choices} marks={round.marks} result={round.picked === null ? null : { picked: round.picked, right: question.right }} onPick={pick} />}

      {!ready && <Typography role="status" sx={{ ...inkSx, position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>Đang tải vách đá…</Typography>}
      {seconds !== null && (
        <Box role="dialog" aria-label="Tới đỉnh" sx={{ ...inkSx, position: "absolute", inset: 0, display: "grid", placeContent: "center", justifyItems: "center", gap: 2, p: 3, textAlign: "center", bgcolor: "rgba(5,14,26,.6)" }}>
          <Typography variant="h1">Tới đỉnh!</Typography>
          <Typography>Leo 100 m trong {Math.round(seconds)} giây, đúng {score}/{asked} câu.</Typography>
          <ErgButton autoFocus onClick={onAgain}>Leo lại</ErgButton>
        </Box>
      )}
    </Box>
  );
}
