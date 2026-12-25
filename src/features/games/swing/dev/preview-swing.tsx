// DEV ONLY: /student/games/swing plays the trial climb without a room or backend.
// Reached through a dynamic import behind import.meta.env.DEV, so three.js and the art are not in production builds.
import Box from "@mui/material/Box";
import { useEffect, useRef, useState } from "react";

import { ROUND } from "@/features/games/climb/engine/climb-rounds";
import { SAMPLE_QUESTIONS } from "@/features/games/swing/dev/sample-questions";
import { startSwing, type SwingGame } from "@/features/games/swing/engine/start-swing";
import type { Phase, SwingRound } from "@/features/games/swing/engine/swing-run";
import { SwingHud, stageSx } from "@/features/games/swing/ui/swing-hud";
import { SWING_ROUND_COPY } from "@/features/games/swing/ui/round-copy";
import { scoreQuestion } from "@/domain/quiz/quiz";
import type { AnswerPayload } from "@/domain/quiz/types";
import { QuestionCard, type AnswerOutcome } from "@/features/games/ui/question-card";

const NOTE_MS = 2600;

type Round = { kind: SwingRound; marks: boolean[]; outcome: AnswerOutcome | null };


export default function PreviewSwing() {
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
  const [best, setBest] = useState(0);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!stageRef.current) return undefined;
    const game = startSwing(stageRef.current, {
      onReady: () => setReady(true),
      onHeight: setHeight,
      onHearts: (hearts, shield) => setLife({ hearts, shield }),
      onRound: (kind) => setRound({ kind, marks: [], outcome: null }),
      onQuickIn: setQuickIn,
      onPhase: setPhase,
      onBest: setBest,
    });
    gameRef.current = game;
    return () => {
      gameRef.current = null;
      game.destroy();
    };
  }, []);

  useEffect(() => {
    if (!note) return undefined;
    const timer = window.setTimeout(() => setNote(null), NOTE_MS);
    return () => window.clearTimeout(timer);
  }, [note]);

  const question = SAMPLE_QUESTIONS[asked % SAMPLE_QUESTIONS.length];
  const submit = (answer: AnswerPayload) => {
    if (!round || round.outcome) return;
    const correct = scoreQuestion(question, answer).correct;
    setRound({ ...round, marks: [...round.marks, correct], outcome: { correct, known: true, solution: "" } });
  };
  // Next question, or pay the round out.
  const next = () => {
    if (!round?.outcome) return;
    setAsked((count) => count + 1);
    if (round.marks.length < ROUND.questions) {
      setRound({ ...round, outcome: null });
      return;
    }
    const right = round.marks.filter(Boolean).length;
    const meters = Math.floor(gameRef.current?.finishRound(right) ?? 0);
    setRound(null);
    setNote(`Đúng ${right}/${ROUND.questions} · đi tiếp từ ${meters} m${right === ROUND.questions ? " · có khiên" : ""}`);
  };

  return (
    <Box sx={stageSx}>
      <Box ref={stageRef} sx={{ position: "absolute", inset: 0, cursor: "crosshair", touchAction: "none" }} />
      <SwingHud height={height} best={best} life={life} phase={phase} ready={ready} note={round ? null : (note ?? (quickIn !== null ? `Câu hỏi nhanh sau ${quickIn}` : null))} onJump={() => gameRef.current?.jump()} />
      {round && <QuestionCard key={`${round.kind}-${asked}`} kind={round.kind} copy={SWING_ROUND_COPY} total={ROUND.questions} marks={round.marks} question={question} outcome={round.outcome} locked={false} onSubmit={submit} onNext={next} />}
    </Box>
  );
}
