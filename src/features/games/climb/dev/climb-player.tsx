// DEV ONLY: one climber with their screen, questions and score. The trials put one or two of these on the page.
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ShieldIcon from "@mui/icons-material/Shield";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

import { scoreQuestion } from "@/domain/quiz/quiz";
import type { AnswerPayload, AnswerResult } from "@/domain/quiz/types";
import heartUrl from "@/features/games/climb/assets/shared/heart.webp";
import { SAMPLE_QUESTIONS } from "@/features/games/climb/dev/sample-questions";
import type { MapId } from "@/features/games/climb/engine/climb-level";
import { advanceDeck, questionsIn, ROUND, type RoundKind } from "@/features/games/climb/engine/climb-rounds";
import type { ClimbSetup, RopeNotice } from "@/features/games/climb/engine/climb-scene";
import { startClimb, type ClimbGame } from "@/features/games/climb/engine/start-climb";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { MAP_NAMES, STAGE_METERS } from "@/features/games/climb/ui/map-names";
import { ANSWER_KEYS, QuestionCard } from "@/features/games/climb/ui/question-card";

/** How long the right answer stays on screen before the next question. */
const FEEDBACK_MS = { right: 800, wrong: 1800 } as const;
const LAUNCH_NOTE_MS = 2600;

type Round = { kind: RoundKind; marks: boolean[]; result: AnswerResult | null };
type Score = { right: number; answered: number };
/** Names of the keys in the hints, and the keys of the answers. */
export type PlayerKeys = { move: string; jump: string; pull: string; answers: readonly string[] };

export const SOLO_KEYS: PlayerKeys = { move: "← →", jump: "Space", pull: "S", answers: ANSWER_KEYS };

function roundNote(kind: RoundKind, right: number, meters: number | null) {
  if (kind === "PULL") return right ? "Kéo được bạn lên rồi!" : "Sai rồi, bấm kéo để thử câu khác";
  const shield = right === ROUND.questions ? " · có khiên" : "";
  const score = `Đúng ${right}/${ROUND.questions}`;
  if (meters === null) return score;
  if (kind === "HEARTS") return right === 0 ? `${score} · rơi xuống ${Math.floor(meters)} m, còn 1 tim` : `${score} · hồi ${right} tim${shield}`;
  if (kind === "FALL") return right === 0 ? `${score} · rơi luôn!` : `${score} · bắn về ${Math.floor(meters)} m${shield}`;
  return `${score} · độ cao ${Math.floor(meters)} m${shield}`;
}

const ropeNote = (notice: RopeNotice, keys: PlayerKeys) =>
  ({
    waitStart: "Chờ bạn trả lời xong để cùng bắn lên",
    waitTop: "Tới đỉnh rồi, chờ bạn lên cùng",
    taut: "Dây căng! Chờ bạn leo lên",
    hanging: `Bạn đang treo trên dây · giữ ${keys.jump} để leo lên`,
    pull: `Bạn mình đang treo · bấm ${keys.pull} để kéo lên`,
    carried: "Đang được cõng · bấm phím di chuyển để xuống",
    carrying: "Bạn mình đứng yên, mình đang cõng",
  })[notice];

type Control = "left" | "right" | "jump" | "pull";
type HoldButtonProps = { label: string; input: Control; onHold: (input: Control, down: boolean) => void; children: ReactNode };

function HoldButton({ label, input, onHold, children }: HoldButtonProps) {
  const release = () => onHold(input, false);
  return (
    <ButtonBase
      aria-label={label}
      onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        onHold(input, true);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(event) => event.preventDefault()}
      sx={{ ...gamePanelSx, width: 72, height: 72, borderRadius: "50%", opacity: 0.85, touchAction: "none", WebkitTouchCallout: "none" }}
    >
      {children}
    </ButtonBase>
  );
}

type ClimbPlayerProps = {
  /** A new map starts a new game; score, questions and best height go on. */
  map: MapId;
  /** Summits already reached: each one is worth its meters. */
  stage: number;
  /** Read once, when the game starts. */
  setup?: ClimbSetup;
  keys?: PlayerKeys;
  /** Half of a screen: smaller panels. */
  compact?: boolean;
  /** The running game, or null when it is gone. */
  onGame?: (game: ClimbGame | null) => void;
  onMeters?: (meters: number) => void;
  /** On the summit, with the seconds it took. */
  onFinish: (seconds: number) => void;
};

export function ClimbPlayer({ map, stage, setup, keys = SOLO_KEYS, compact = false, onGame, onMeters, onFinish }: ClimbPlayerProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<ClimbGame | null>(null);
  const [ready, setReady] = useState(false);
  const [height, setHeight] = useState(0);
  const [best, setBest] = useState(0);
  const [fps, setFps] = useState(0);
  const [round, setRound] = useState<Round | null>(null);
  const [deck, setDeck] = useState<string[]>(() => SAMPLE_QUESTIONS.map((question) => question.id));
  const [score, setScore] = useState<Score>({ right: 0, answered: 0 });
  const [life, setLife] = useState<{ hearts: number; shield: boolean }>({ hearts: ROUND.hearts, shield: false });
  const [quickIn, setQuickIn] = useState<number | null>(null);
  const [rope, setRope] = useState<RopeNotice | null>(null);
  const [launchNote, setLaunchNote] = useState<string | null>(null);

  // The game lives as long as the component; it always calls the newest callbacks.
  const latest = useRef({ onGame, onMeters, onFinish, stage, setup });
  useEffect(() => {
    latest.current = { onGame, onMeters, onFinish, stage, setup };
  });

  useEffect(() => {
    if (!stageRef.current) return undefined;
    const game = startClimb(
      stageRef.current,
      map,
      {
        onReady: () => {
          setReady(true);
          latest.current.onGame?.(game);
        },
        onHeight: (stageMeters) => {
          const meters = latest.current.stage * STAGE_METERS + stageMeters;
          setHeight(meters);
          setBest((previous) => Math.max(previous, meters));
          latest.current.onMeters?.(meters);
        },
        onFinish: (seconds) => latest.current.onFinish(seconds),
        onRound: (kind) => setRound({ kind, marks: [], result: null }),
        onQuickIn: setQuickIn,
        onHearts: (hearts, shield) => setLife({ hearts, shield }),
        onRope: setRope,
      },
      latest.current.setup,
    );
    gameRef.current = game;
    const timer = window.setInterval(() => setFps(game.fps()), 1000);
    return () => {
      window.clearInterval(timer);
      gameRef.current = null;
      setReady(false);
      latest.current.onGame?.(null);
      game.destroy();
    };
  }, [map]);

  // After the feedback: next question, or pay the round out and let the knight fly.
  useEffect(() => {
    if (!round?.result) return undefined;
    const correct = round.result.correct;
    const timer = window.setTimeout(() => {
      setDeck((current) => advanceDeck(current, correct));
      if (round.marks.length < questionsIn(round.kind)) {
        setRound({ ...round, result: null });
        return;
      }
      const right = round.marks.filter(Boolean).length;
      const landing = gameRef.current?.finishRound(right) ?? null;
      const meters = landing === null ? null : landing + stage * STAGE_METERS;
      setRound(null);
      setLaunchNote(roundNote(round.kind, right, meters));
    }, correct ? FEEDBACK_MS.right : FEEDBACK_MS.wrong);
    return () => window.clearTimeout(timer);
  }, [round, stage]);

  useEffect(() => {
    if (!launchNote) return undefined;
    const timer = window.setTimeout(() => setLaunchNote(null), LAUNCH_NOTE_MS);
    return () => window.clearTimeout(timer);
  }, [launchNote]);

  const question = SAMPLE_QUESTIONS.find((item) => item.id === deck[0]);
  const answer = (payload: AnswerPayload) => {
    if (!round || round.result || !question) return;
    const result = scoreQuestion(question, payload);
    setScore((current) => ({ right: current.right + Number(result.correct), answered: current.answered + 1 }));
    setRound({ ...round, marks: [...round.marks, result.correct], result });
  };

  const hold = (input: Control, down: boolean) => gameRef.current?.press(input, down);
  const note = quickIn !== null ? `Câu hỏi nhanh sau ${quickIn}` : rope ? ropeNote(rope, keys) : launchNote;
  const gap = compact ? 8 : 16;

  return (
    <Box sx={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      <Box ref={stageRef} sx={{ position: "absolute", inset: 0 }} />

      <Box sx={{ ...gamePanelSx, position: "absolute", left: gap, top: gap, px: 2, py: 1 }}>
        <Typography variant="caption" component="p">Màn {stage + 1} · {MAP_NAMES[map]}</Typography>
        <Typography variant="h4" component="p" sx={{ fontVariantNumeric: "tabular-nums" }}>{height} m</Typography>
        {!compact && <Typography variant="caption" component="p">Cao nhất {best} m · đỉnh màn này {(stage + 1) * STAGE_METERS} m</Typography>}
        <Box role="img" aria-label={`Còn ${life.hearts} trên ${ROUND.hearts} tim${life.shield ? ", có khiên" : ""}`} sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.5 }}>
          {Array.from({ length: ROUND.hearts }, (_, index) => (
            <Box key={index} component="img" src={heartUrl} alt="" sx={{ width: compact ? 20 : 26, filter: index < life.hearts ? "none" : "grayscale(1) brightness(.55)" }} />
          ))}
          {life.shield && <ShieldIcon fontSize="small" />}
        </Box>
      </Box>
      <Box sx={{ ...gamePanelSx, position: "absolute", right: gap, top: gap, px: 1.5, py: 0.5 }}>
        <Typography variant="caption">Đúng {score.right}/{score.answered} câu · {fps} hình/giây</Typography>
      </Box>

      <Box sx={{ position: "absolute", left: 20, bottom: 20, display: "none", gap: 2, "@media (pointer: coarse)": { display: "flex" } }}>
        <HoldButton label="Sang trái" input="left" onHold={hold}><ArrowBackIcon fontSize="large" /></HoldButton>
        <HoldButton label="Sang phải" input="right" onHold={hold}><ArrowForwardIcon fontSize="large" /></HoldButton>
      </Box>
      <Box sx={{ position: "absolute", right: 20, bottom: 20, display: "none", "@media (pointer: coarse)": { display: "block" } }}>
        <HoldButton label="Nhảy" input="jump" onHold={hold}><ArrowUpwardIcon fontSize="large" /></HoldButton>
      </Box>
      {rope === "pull" ? (
        <Box sx={{ position: "absolute", left: "50%", bottom: 20, transform: "translateX(-50%)" }}>
          <HoldButton label="Kéo bạn lên" input="pull" onHold={hold}><Typography variant="subtitle2" component="span">Kéo</Typography></HoldButton>
        </Box>
      ) : (
        <Typography variant="caption" sx={{ ...gamePanelSx, position: "absolute", left: "50%", bottom: gap, transform: "translateX(-50%)", px: 2, py: 0.5, whiteSpace: "nowrap", "@media (pointer: coarse)": { display: "none" } }}>
          {keys.move} để chạy · {keys.jump} để nhảy, bấm thêm lần nữa để nhảy hai lần
        </Typography>
      )}

      {note && (
        <Typography role="status" variant="subtitle1" component="p" sx={{ ...gamePanelSx, position: "absolute", left: "50%", top: compact ? 100 : 16, transform: "translateX(-50%)", px: 2.5, py: 0.75, whiteSpace: "nowrap" }}>{note}</Typography>
      )}
      {round && question && <QuestionCard key={`${round.kind}-${question.id}-${score.answered - Number(round.result !== null)}`} kind={round.kind} marks={round.marks} question={question} result={round.result} onSubmit={answer} keys={keys.answers} />}
      {!ready && <Typography role="status" sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "common.white" }}>Đang tải map…</Typography>}
    </Box>
  );
}
