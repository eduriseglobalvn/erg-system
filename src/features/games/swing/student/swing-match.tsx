// One student's climb in a room: the cliff, the LMS question card, and the height the teacher sees.
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { ROUND } from "@/features/games/climb/engine/climb-rounds";
import { useRounds } from "@/features/games/climb/student/use-rounds";
import type { ClientMessage, PlayerState } from "@/features/games/game-types";
import { formatClock } from "@/features/games/hack/ui/hack-ui";
import { remainingMs, type RoomViewState } from "@/features/games/room-state";
import { startSwing, type SwingGame } from "@/features/games/swing/engine/start-swing";
import type { Phase, SwingRound } from "@/features/games/swing/engine/swing-run";
import { firstSwing, seedFromRoom, toProgress } from "@/features/games/swing/student/room-seed";
import { SWING_ROUND_COPY } from "@/features/games/swing/ui/round-copy";
import { SwingHud, stageSx } from "@/features/games/swing/ui/swing-hud";
import { QuestionCard } from "@/features/games/ui/question-card";
import { useNow } from "@/features/games/use-now";

const NOTE_MS = 2600;
const REPORT_MS = 500;
/** The clock turns yellow for the last seconds. */
const HURRY_MS = 30_000;

function Clock({ state }: { state: RoomViewState }) {
  const left = remainingMs(state, useNow(250));
  return <Typography role="timer" aria-label="Thời gian còn lại" variant="h5" component="p" sx={{ mt: 1, fontVariantNumeric: "tabular-nums", color: left < HURRY_MS ? "warning.light" : undefined }}>{formatClock(left)}</Typography>;
}

type SwingMatchProps = { roomId: string; state: RoomViewState; me: PlayerState; send: (message: ClientMessage) => boolean };

export function SwingMatch({ roomId, state, me, send }: SwingMatchProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [game, setGame] = useState<SwingGame | null>(null);
  const [ready, setReady] = useState(false);
  const [height, setHeight] = useState(0);
  const [best, setBest] = useState(0);
  const [life, setLife] = useState({ hearts: ROUND.hearts as number, shield: false });
  const [phase, setPhase] = useState<Phase>("question");
  const [quickIn, setQuickIn] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const rounds = useRounds(state, send);
  const report = useRef({ meters: 0, hearts: ROUND.hearts as number, phase: "question" as Phase, sent: "" });
  const held = state.phase !== "RUNNING" || state.connection !== "open";

  const opened = useEffectEvent((kind: SwingRound) => rounds.open(kind));
  // Mounted once: a reload starts again from the height the server kept.
  const resume = useRef(firstSwing(me));
  useEffect(() => {
    if (!stageRef.current) return undefined;
    const started = startSwing(stageRef.current, {
      onReady: () => setReady(true),
      onHeight: (meters) => {
        setHeight(meters);
        report.current.meters = meters;
      },
      onHearts: (hearts, shield) => {
        setLife({ hearts, shield });
        report.current.hearts = hearts;
      },
      onRound: (kind) => opened(kind),
      onQuickIn: setQuickIn,
      onPhase: (next) => {
        setPhase(next);
        report.current.phase = next;
      },
      onBest: setBest,
    }, seedFromRoom(roomId), resume.current);
    setGame(started);
    return () => {
      setGame(null);
      started.destroy();
    };
  }, [roomId]);

  useEffect(() => game?.pause(held), [game, held]);

  const payOut = useEffectEvent(() => {
    if (!game || !rounds.paid) return;
    const { right } = rounds.paid;
    const meters = Math.floor(game.finishRound(right));
    setNote(`Đúng ${right}/${ROUND.questions} · đi tiếp từ ${meters} m${right === ROUND.questions ? " · có khiên" : ""}`);
  });
  const paidNo = rounds.paid?.no;
  useEffect(() => payOut(), [game, paidNo]);

  useEffect(() => {
    if (!note) return undefined;
    const timer = window.setTimeout(() => setNote(null), NOTE_MS);
    return () => window.clearTimeout(timer);
  }, [note]);

  useEffect(() => {
    if (held) return undefined;
    const timer = window.setInterval(() => {
      const { sent, ...now } = report.current;
      const data = toProgress(now);
      const key = JSON.stringify(data);
      if (key !== sent && send({ type: "progress", data })) report.current.sent = key;
    }, REPORT_MS);
    return () => window.clearInterval(timer);
  }, [held, send]);

  const shown = rounds.card ? null : rounds.waiting ? "Đang lấy câu hỏi…" : (note ?? (quickIn !== null ? `Câu hỏi nhanh sau ${quickIn}` : null));
  return (
    <Box sx={stageSx}>
      <Box ref={stageRef} sx={{ position: "absolute", inset: 0, cursor: "crosshair", touchAction: "none" }} />
      <SwingHud
        height={height}
        best={best}
        life={life}
        phase={phase}
        ready={ready}
        note={shown}
        onJump={() => game?.jump()}
        corner={
          <>
            <Clock state={state} />
            {state.leaderboard?.me && <Typography variant="caption" component="p">Hạng {state.leaderboard.me.rank}</Typography>}
          </>
        }
      />
      {rounds.card && <QuestionCard {...rounds.card} kind={rounds.card.kind as SwingRound} copy={SWING_ROUND_COPY} key={rounds.card.key} onSubmit={rounds.answer} onNext={rounds.next} />}
    </Box>
  );
}
