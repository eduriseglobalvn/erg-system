// The climb itself: the engine on the whole screen, with the HUD and the questions over it.
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useCallback, useEffect, useEffectEvent, useRef, useState, type PointerEvent, type ReactNode } from "react";

import { heartsBack, repeats, ROUND, type RoundKind } from "@/features/games/climb/engine/climb-rounds";
import type { MapId } from "@/features/games/climb/engine/climb-level";
import type { RopeMate } from "@/features/games/climb/engine/climb-rope";
import type { ClimbSetup, RopeNotice } from "@/features/games/climb/engine/climb-scene";
import { startClimb, type ClimbGame } from "@/features/games/climb/engine/start-climb";
import { HeartHud, type HeartNote } from "@/features/games/climb/student/heart-hud";
import type { useRounds } from "@/features/games/use-rounds";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { MAP_NAMES, STAGE_METERS } from "@/features/games/climb/ui/map-names";
import { CLIMB_AGAIN_COPY, CLIMB_ROUND_COPY } from "@/features/games/climb/ui/round-copy";
import { keyframes } from "@mui/material/styles";
import { alertColor } from "@/features/games/teacher/host/host-styles";
import { GAME_EXIT_ROOM } from "@/features/games/ui/game-exit";
import { QuestionCard } from "@/features/games/ui/question-card";

const LAUNCH_NOTE_MS = 2600;
const HEART_NOTE_MS = 1600;

function roundNote(kind: RoundKind, right: number, total: number, meters: number | null) {
  if (kind === "PULL") return right ? "Kéo được bạn lên rồi!" : "Sai rồi, bấm kéo để thử câu khác";
  const shield = right === total ? " · có khiên" : "";
  const score = `Đúng ${right}/${total}`;
  if (meters === null) return score;
  if (kind === "HEARTS") return `${score} · hồi ${heartsBack(right)} tim${shield}`;
  if (kind === "FALL") return `${score} · bắn về ${Math.floor(meters)} m${shield}`;
  return `${score} · độ cao ${Math.floor(meters)} m${shield}`;
}

/** A note slides down from the top edge. */
const drop = keyframes`from { opacity: 0; transform: translateY(-12px); }`;
const ROPE_NOTES: Record<RopeNotice, string> = {
  waitStart: "Chờ bạn trả lời xong để cùng bắn lên",
  waitTop: "Tới đỉnh rồi, chờ bạn lên cùng",
  taut: "Dây căng! Chờ bạn leo lên",
  hanging: "Bạn đang treo trên dây · giữ nhảy để leo lên",
  pull: "Bạn mình đang treo · bấm S hoặc nút Kéo để kéo lên",
  carried: "Đang được cõng · bấm phím di chuyển để xuống",
  carrying: "Bạn mình đứng yên, mình đang cõng",
};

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

type ClimbPlayProps = {
  /** Mount with a key per stage: every stage is a new game. */
  map: MapId;
  /** Summits already reached: each one is worth its meters. */
  stage: number;
  /** Read once, when the game starts. */
  setup: ClimbSetup;
  /** Everybody else on the rope; empty in the other modes. */
  mates: readonly RopeMate[];
  rounds: ReturnType<typeof useRounds<RoundKind>>;
  /** Paused by the teacher or without a connection. */
  held: boolean;
  /** Clock, rank and mates, at the top right. */
  corner: ReactNode;
  /** The running game, or null when it is gone. */
  onGame: (game: ClimbGame | null) => void;
  onMove: (meters: number, hearts: number) => void;
  onFinish: () => void;
};

export function ClimbPlay({ map, stage, setup, mates, rounds, held, corner, onGame, onMove, onFinish }: ClimbPlayProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [game, setGame] = useState<ClimbGame | null>(null);
  const [height, setHeight] = useState(0);
  const [life, setLife] = useState<{ hearts: number; shield: boolean }>({ hearts: setup.resume?.hearts ?? ROUND.hearts, shield: false });
  const [quickIn, setQuickIn] = useState<number | null>(null);
  const [rope, setRope] = useState<RopeNotice | null>(null);
  const [launchNote, setLaunchNote] = useState<string | null>(null);
  const [heartNote, setHeartNote] = useState<HeartNote | null>(null);

  // The game lives as long as the component; it always calls the newest callbacks.
  const opened = useEffectEvent((kind: RoundKind, again?: boolean) => rounds.open(kind, again));
  const finished = useEffectEvent(() => onFinish());
  const announce = useEffectEvent((next: ClimbGame | null) => onGame(next));
  const start = useEffectEvent((parent: HTMLElement) => {
    const started: ClimbGame = startClimb(
      parent,
      map,
      {
        onReady: () => {
          setGame(started);
          announce(started);
        },
        onHeight: (meters) => setHeight(stage * STAGE_METERS + meters),
        onFinish: finished,
        onRound: opened,
        onQuickIn: setQuickIn,
        onHearts: (hearts, shield) => setLife({ hearts, shield }),
        onHeartTouch: (taken) => setHeartNote((last) => ({ taken, no: (last?.no ?? 0) + 1 })),
        onRope: setRope,
      },
      { ...setup, stage },
    );
    return started;
  });
  useEffect(() => {
    if (!stageRef.current) return undefined;
    const started = start(stageRef.current);
    return () => {
      setGame(null);
      announce(null);
      started.destroy();
    };
  }, []);

  useEffect(() => game?.pause(held), [game, held]);
  useEffect(() => game?.setMates(mates), [game, mates]);

  const moved = useEffectEvent(() => onMove(height, life.hearts));
  useEffect(() => moved(), [height, life.hearts]);

  const payOut = useEffectEvent(() => {
    if (!game || !rounds.paid) return;
    const { kind, right, total } = rounds.paid;
    const landing = game.finishRound(right, total);
    // A repeated round says why on its own card.
    setLaunchNote(repeats(kind, right) ? null : roundNote(kind, right, total, landing === null ? null : landing + stage * STAGE_METERS));
  });
  const paidNo = rounds.paid?.no;
  useEffect(() => payOut(), [game, paidNo]);

  useEffect(() => {
    if (!launchNote) return undefined;
    const timer = window.setTimeout(() => setLaunchNote(null), LAUNCH_NOTE_MS);
    return () => window.clearTimeout(timer);
  }, [launchNote]);

  useEffect(() => {
    if (!heartNote) return undefined;
    const timer = window.setTimeout(() => setHeartNote(null), HEART_NOTE_MS);
    return () => window.clearTimeout(timer);
  }, [heartNote]);

  const hold = useCallback((input: Control, down: boolean) => game?.press(input, down), [game]);
  const note = rounds.waiting ? "Đang lấy câu hỏi…" : quickIn !== null ? `Câu hỏi nhanh sau ${quickIn}` : rope ? ROPE_NOTES[rope] : launchNote;

  return (
    <Box sx={{ position: "absolute", inset: 0, overflow: "hidden", userSelect: "none", WebkitUserSelect: "none", touchAction: "none" }}>
      <Box ref={stageRef} sx={{ position: "absolute", inset: 0 }} />

      <Box sx={{ ...gamePanelSx, position: "absolute", left: 16, top: 16, px: 2, py: 1, minWidth: 168 }}>
        <Typography variant="caption" component="p">Màn {stage + 1} · {MAP_NAMES[map]}</Typography>
        <Typography variant="h4" component="p" sx={{ fontVariantNumeric: "tabular-nums" }}>{height} m</Typography>
        <Typography variant="caption" component="p">Đỉnh màn này {(stage + 1) * STAGE_METERS} m</Typography>
        <Box aria-hidden sx={{ my: 0.5, height: 6, borderRadius: "3px", bgcolor: "rgba(255,255,255,.22)", overflow: "hidden" }}>
          <Box sx={{ width: `${Math.min(100, Math.max(0, ((height - stage * STAGE_METERS) / STAGE_METERS) * 100))}%`, height: "100%", bgcolor: alertColor, transition: "width .3s ease-out" }} />
        </Box>
        <HeartHud hearts={life.hearts} shield={life.shield} note={heartNote} />
      </Box>
      <Box sx={{ ...gamePanelSx, position: "absolute", right: GAME_EXIT_ROOM, top: 16, px: 2, py: 1, textAlign: "right" }}>{corner}</Box>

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
        <Typography variant="caption" sx={{ ...gamePanelSx, position: "absolute", left: "50%", bottom: 16, transform: "translateX(-50%)", px: 2, py: 0.5, whiteSpace: "nowrap", "@media (pointer: coarse)": { display: "none" } }}>
          ← → để chạy · Space để nhảy, bấm thêm lần nữa để nhảy hai lần
        </Typography>
      )}

      {note && (
        <Typography key={note.replace(/\d+/g, "")} role="status" variant="subtitle1" component="p" sx={{ ...gamePanelSx, position: "absolute", left: "50%", top: 16, translate: "-50% 0", px: 2.5, py: 0.75, whiteSpace: "nowrap", animation: `${drop} 260ms ease-out`, "@media (prefers-reduced-motion: reduce)": { animation: "none" } }}>{note}</Typography>
      )}
      {rounds.card && <QuestionCard {...rounds.card} copy={rounds.card.again ? CLIMB_AGAIN_COPY : CLIMB_ROUND_COPY} key={rounds.card.key} onSubmit={rounds.answer} onNext={rounds.next} />}
      {!game && <Typography role="status" sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "common.white" }}>Đang tải map…</Typography>}
    </Box>
  );
}
