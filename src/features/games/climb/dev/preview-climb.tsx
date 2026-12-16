// DEV ONLY: /student/games/climb plays the trial climb without a room or backend.
// Reached through a dynamic import behind import.meta.env.DEV, so Phaser and the art are not in production builds yet.
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ShieldIcon from "@mui/icons-material/Shield";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { scoreQuestion } from "@/domain/quiz/quiz";
import type { AnswerPayload, AnswerResult } from "@/domain/quiz/types";
import heartUrl from "@/features/games/climb/assets/shared/heart.webp";
import { SAMPLE_QUESTIONS } from "@/features/games/climb/dev/sample-questions";
import type { ClimbInput } from "@/features/games/climb/engine/climb-physics";
import type { MapId } from "@/features/games/climb/engine/climb-level";
import { advanceDeck, ROUND, type RoundKind } from "@/features/games/climb/engine/climb-rounds";
import { artUrl } from "@/features/games/climb/engine/climb-skins";
import { startClimb, type ClimbGame } from "@/features/games/climb/engine/start-climb";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { QuestionCard } from "@/features/games/climb/ui/question-card";

/** How long the right answer stays on screen before the next question. */
const FEEDBACK_MS = { right: 800, wrong: 1800 } as const;
const LAUNCH_NOTE_MS = 2600;

type Round = { kind: RoundKind; marks: boolean[]; result: AnswerResult | null };

function roundNote(kind: RoundKind, right: number, meters: number) {
  const shield = right === ROUND.questions ? " · có khiên" : "";
  const score = `Đúng ${right}/${ROUND.questions}`;
  if (kind === "HEARTS") return right === 0 ? `${score} · rơi xuống ${Math.floor(meters)} m, còn 1 tim` : `${score} · hồi ${right} tim${shield}`;
  if (kind === "FALL") return right === 0 ? `${score} · rơi luôn!` : `${score} · bắn về ${Math.floor(meters)} m${shield}`;
  return `${score} · độ cao ${Math.floor(meters)} m${shield}`;
}

type HoldButtonProps = { label: string; input: keyof ClimbInput; onHold: (input: keyof ClimbInput, down: boolean) => void; children: ReactNode };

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

const MAP_NAMES: Record<MapId, string> = { snow: "Núi tuyết", desert: "Sa mạc", forest: "Rừng" };

// Above the TanStack devtools button, which would cover the left arrow on phones.
const stageSx = { position: "fixed", inset: 0, zIndex: 100001, overflow: "hidden", bgcolor: "grey.900", userSelect: "none", WebkitUserSelect: "none", touchAction: "none" } as const;

export default function PreviewClimb() {
  const [map, setMap] = useState<MapId | null>(null);
  if (map) return <ClimbTrial key={map} map={map} onLeave={() => setMap(null)} />;
  return (
    <Box sx={{ ...stageSx, display: "grid", placeContent: "center", gap: 2, p: 2 }}>
      <Typography variant="h5" component="h1" sx={{ color: "common.white", textAlign: "center" }}>Chọn map</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 300px))", gap: 2 }}>
        {(Object.keys(MAP_NAMES) as MapId[]).map((id) => (
          <ButtonBase key={id} onClick={() => setMap(id)} sx={{ ...gamePanelSx, display: "block", overflow: "hidden", "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "warning.main" } }}>
            <Box component="img" src={artUrl(id, "backdrop")} alt="" sx={{ display: "block", width: "100%", aspectRatio: "16 / 10", objectFit: "cover", objectPosition: "bottom" }} />
            <Typography variant="subtitle1" component="span" sx={{ display: "block", py: 1 }}>{MAP_NAMES[id]}</Typography>
          </ButtonBase>
        ))}
      </Box>
    </Box>
  );
}

function ClimbTrial({ map, onLeave }: { map: MapId; onLeave: () => void }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<ClimbGame | null>(null);
  const [ready, setReady] = useState(false);
  const [height, setHeight] = useState(0);
  const [best, setBest] = useState(0);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [fps, setFps] = useState(0);
  const [round, setRound] = useState<Round | null>(null);
  const [deck, setDeck] = useState<string[]>(() => SAMPLE_QUESTIONS.map((question) => question.id));
  const [score, setScore] = useState({ right: 0, answered: 0 });
  const [life, setLife] = useState<{ hearts: number; shield: boolean }>({ hearts: ROUND.hearts, shield: false });
  const [quickIn, setQuickIn] = useState<number | null>(null);
  const [launchNote, setLaunchNote] = useState<string | null>(null);

  useEffect(() => {
    if (!stageRef.current) return;
    const game = startClimb(stageRef.current, map, {
      onReady: () => setReady(true),
      onHeight: (meters) => {
        setHeight(meters);
        setBest((previous) => Math.max(previous, meters));
      },
      onFinish: setSeconds,
      onRound: (kind) => setRound({ kind, marks: [], result: null }),
      onQuickIn: setQuickIn,
      onHearts: (hearts, shield) => setLife({ hearts, shield }),
    });
    gameRef.current = game;
    const timer = window.setInterval(() => setFps(game.fps()), 1000);
    return () => {
      window.clearInterval(timer);
      gameRef.current = null;
      game.destroy();
    };
  }, [map]);

  // After the feedback: next question, or pay the round out and let the knight fly.
  useEffect(() => {
    if (!round?.result) return undefined;
    const correct = round.result.correct;
    const timer = window.setTimeout(() => {
      setDeck((current) => advanceDeck(current, correct));
      if (round.marks.length < ROUND.questions) {
        setRound({ ...round, result: null });
        return;
      }
      const right = round.marks.filter(Boolean).length;
      const meters = gameRef.current?.finishRound(right) ?? 0;
      setRound(null);
      setLaunchNote(roundNote(round.kind, right, meters));
    }, correct ? FEEDBACK_MS.right : FEEDBACK_MS.wrong);
    return () => window.clearTimeout(timer);
  }, [round]);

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

  const hold = (input: keyof ClimbInput, down: boolean) => gameRef.current?.press(input, down);

  return (
    <Box sx={stageSx}>
      <Box ref={stageRef} sx={{ position: "absolute", inset: 0 }} />

      <Box sx={{ ...gamePanelSx, position: "absolute", left: 16, top: 16, px: 2, py: 1 }}>
        <Typography variant="caption" component="p">Độ cao</Typography>
        <Typography variant="h4" component="p" sx={{ fontVariantNumeric: "tabular-nums" }}>{height} m</Typography>
        <Typography variant="caption" component="p">Cao nhất {best} m · đích 100 m</Typography>
        <Box role="img" aria-label={`Còn ${life.hearts} trên ${ROUND.hearts} tim${life.shield ? ", có khiên" : ""}`} sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.5 }}>
          {Array.from({ length: ROUND.hearts }, (_, index) => (
            <Box key={index} component="img" src={heartUrl} alt="" sx={{ width: 26, filter: index < life.hearts ? "none" : "grayscale(1) brightness(.55)" }} />
          ))}
          {life.shield && <ShieldIcon fontSize="small" />}
        </Box>
      </Box>
      <Box sx={{ ...gamePanelSx, position: "absolute", right: 16, top: 16, px: 1.5, py: 0.5 }}>
        <Typography variant="caption">Đúng {score.right}/{score.answered} câu · {fps} hình/giây</Typography>
      </Box>

      <Box sx={{ position: "absolute", left: 20, bottom: 20, display: "none", gap: 2, "@media (pointer: coarse)": { display: "flex" } }}>
        <HoldButton label="Sang trái" input="left" onHold={hold}><ArrowBackIcon fontSize="large" /></HoldButton>
        <HoldButton label="Sang phải" input="right" onHold={hold}><ArrowForwardIcon fontSize="large" /></HoldButton>
      </Box>
      <Box sx={{ position: "absolute", right: 20, bottom: 20, display: "none", "@media (pointer: coarse)": { display: "block" } }}>
        <HoldButton label="Nhảy" input="jump" onHold={hold}><ArrowUpwardIcon fontSize="large" /></HoldButton>
      </Box>
      <Typography variant="caption" sx={{ ...gamePanelSx, position: "absolute", left: "50%", bottom: 16, transform: "translateX(-50%)", px: 2, py: 0.5, whiteSpace: "nowrap", "@media (pointer: coarse)": { display: "none" } }}>
        ← → để chạy · Space để nhảy, giữ lâu nhảy cao hơn
      </Typography>

      {(quickIn !== null || launchNote) && (
        <Typography role="status" variant="subtitle1" component="p" sx={{ ...gamePanelSx, position: "absolute", left: "50%", top: 16, transform: "translateX(-50%)", px: 2.5, py: 0.75, whiteSpace: "nowrap" }}>
          {quickIn !== null ? `Câu hỏi nhanh sau ${quickIn}` : launchNote}
        </Typography>
      )}
      {round && question && <QuestionCard key={`${round.kind}-${question.id}-${score.answered - Number(round.result !== null)}`} kind={round.kind} marks={round.marks} question={question} result={round.result} onSubmit={answer} />}

      {!ready && <Typography role="status" sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "common.white" }}>Đang tải map…</Typography>}
      {seconds !== null && (
        <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", bgcolor: "rgba(12,20,44,.45)" }}>
          <Box role="dialog" aria-label="Tới đỉnh" sx={{ ...gamePanelSx, px: 5, py: 3, textAlign: "center" }}>
            <Typography variant="h4" component="h1">Tới đỉnh!</Typography>
            <Typography sx={{ my: 1.5 }}>Bạn leo 100 m trong {seconds.toFixed(1)} giây, đúng {score.right}/{score.answered} câu.</Typography>
            <ErgButton variant="text" onClick={onLeave} sx={{ mr: 1, color: "common.white" }}>Đổi map</ErgButton>
            <ErgButton
              autoFocus
              onClick={() => {
                setSeconds(null);
                setScore({ right: 0, answered: 0 });
                gameRef.current?.restart();
              }}
            >
              Leo lại
            </ErgButton>
          </Box>
        </Box>
      )}
    </Box>
  );
}
