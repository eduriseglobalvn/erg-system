// One student's game in a room: the beach, the spades, and the questions in the homework player.
import FlagIcon from "@mui/icons-material/Flag";
import QuizIcon from "@mui/icons-material/Quiz";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { visuallyHidden } from "@mui/utils";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { SKY } from "@/features/games/dig/engine/dig-draw";
import type { DigStage } from "@/features/games/dig/engine/dig-stage";
import { COVERED, crabsLeft, describeCell, describeChange, step } from "@/features/games/dig/engine/dig-view";
import { startDig } from "@/features/games/dig/engine/start-dig";
import { DIG_NAME, DIG_ROUND_COPY, DIG_STAGE_Z } from "@/features/games/dig/ui/dig-look";
import type { ClientMessage, DigData } from "@/features/games/game-types";
import { formatClock } from "@/features/games/hack/ui/hack-ui";
import { remainingMs, type RoomViewState } from "@/features/games/room-state";
import { glassLine } from "@/features/games/teacher/host/host-styles";
import { GAME_EXIT_ROOM } from "@/features/games/ui/game-exit";
import { QuestionCard } from "@/features/games/ui/question-card";
import { useNow } from "@/features/games/use-now";
import { useRounds } from "@/features/games/use-rounds";

/** After the last spade is used the player looks at what it dug up for a moment, then the question comes. */
const ASK_AFTER_MS = 900;
/** The square in the middle of a beach, where the cursor starts. */
const middle = (side: number) => Math.floor(side / 2) * side + Math.floor(side / 2);
/** A mouse click on a button of the HUD leaves the keyboard with the beach. */
const keepFocus = (event: { preventDefault: () => void }) => event.preventDefault();
const ARROWS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };

function Clock({ state }: { state: RoomViewState }) {
  const left = remainingMs(state, useNow(250));
  return <Typography role="timer" aria-label="Thời gian còn lại" variant="h4" component="p" sx={{ fontVariantNumeric: "tabular-nums" }}>{formatClock(left)}</Typography>;
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Box sx={{ textAlign: "center", minWidth: 64 }}>
      <Typography variant="h4" component="p" sx={{ fontVariantNumeric: "tabular-nums" }}>{value.toLocaleString("vi-VN")}</Typography>
      <Typography variant="caption" component="p">{label}</Typography>
    </Box>
  );
}

export function DigMatch({ state, view, send }: { state: RoomViewState; view: DigData; send: (message: ClientMessage) => boolean }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stage, setStage] = useState<DigStage | null>(null);
  const [kind, setKind] = useState<DigStage["kind"]>("3d");
  const [cursor, setCursor] = useState(() => middle(view.side));
  /** What the screen reader says: the square the keyboard moved to. */
  const [spoken, setSpoken] = useState("");
  const [seen, setSeen] = useState(view);
  const [note, setNote] = useState<string | null>("Bấm vào một ô cát để đào. Lần đào đầu luôn an toàn.");
  const rounds = useRounds<"SPADE">(state, send);
  const held = state.phase !== "RUNNING" || state.connection !== "open";
  const asking = rounds.card !== null || rounds.waiting;
  const cleared = view.left === 0;
  const origin = useRef(-1);

  if (seen !== view) {
    setSeen(view);
    const said = describeChange(seen, view);
    if (said) setNote(said);
    // A new beach may be bigger or smaller than where the cursor stood.
    if (seen.side !== view.side) setCursor(middle(view.side));
  }

  const act = (cell: number, flag: boolean) => {
    if (held || asking || cleared || cell < 0 || cell >= view.cells.length) return;
    if (flag) return void send({ type: "dig.flag", data: { cell } });
    if (view.cells[cell] !== COVERED) return;
    if (view.spades <= 0) return rounds.open("SPADE");
    origin.current = cell;
    send({ type: "dig.open", data: { cell } });
  };
  const pick = useEffectEvent(act);
  const hover = useEffectEvent((cell: number) => {
    if (cell >= 0) setCursor(cell);
  });

  useEffect(() => {
    const parent = stageRef.current;
    if (!parent) return undefined;
    let live = true;
    let started: DigStage | null = null;
    void startDig(parent, { onPick: (cell, flag) => pick(cell, flag), onHover: (cell) => hover(cell) }, (next) => live && setKind(next)).then((next) => {
      if (!live) return next.destroy();
      started = next;
      setStage(next);
    });
    return () => {
      live = false;
      started?.destroy();
      setStage(null);
    };
  }, []);
  useEffect(() => stage?.setView(view, origin.current), [stage, view]);
  useEffect(() => stage?.setCursor(cursor), [stage, cursor]);

  const next = () => void send({ type: "dig.next", data: {} });
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    // The question card has its own keys, and so has any button or field that holds the focus.
    if (asking || held || event.ctrlKey || event.metaKey || event.altKey || (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable=true]"))) return;
    const arrow = ARROWS[event.code];
    if (arrow) {
      const to = step(cursor, arrow[0], arrow[1], view.side);
      setCursor(to);
      setSpoken(describeCell(view, to));
    } else if (event.code === "Space" || event.code === "Enter") {
      // A button that holds the focus takes these two keys itself.
      if (event.repeat || (event.target instanceof HTMLElement && event.target.closest("button, a"))) return;
      if (cleared) next();
      else act(cursor, false);
    } else if (event.code === "KeyF") act(cursor, true);
    else if (event.code === "KeyQ" && !cleared) rounds.open("SPADE");
    else return;
    event.preventDefault();
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  // Out of spades: the next question comes by itself, also after a wrong answer.
  const empty = view.spades <= 0 && !cleared && !asking && !held;
  const askAgain = useEffectEvent(() => rounds.open("SPADE"));
  useEffect(() => {
    if (!empty) return undefined;
    const timer = window.setTimeout(askAgain, ASK_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [empty, rounds.paid?.no]);

  return (
    <Box sx={{ position: "fixed", inset: 0, zIndex: DIG_STAGE_Z, overflow: "hidden", userSelect: "none", WebkitUserSelect: "none", background: SKY }}>
      <Box ref={stageRef} role="application" aria-label={`Bãi cát số ${view.level}, ${view.side} hàng ${view.side} cột. Mũi tên chọn ô, Space đào, F cắm cờ, Q lấy câu hỏi.`} sx={{ position: "absolute", inset: 0 }} />
      <Typography aria-live="polite" sx={visuallyHidden}>{spoken}</Typography>

      <Box component="section" aria-label="Điểm và xẻng" sx={{ ...gamePanelSx, position: "absolute", left: 16, top: 16, px: 2, py: 1.25 }}>
        <Typography variant="caption" component="p">{DIG_NAME} · Bãi số {view.level}{kind === "2d" ? " · bản 2D" : ""}</Typography>
        <Box sx={{ display: "flex", gap: 2, mt: 0.5 }}>
          <Stat label="Điểm" value={view.score} />
          <Box sx={{ borderLeft: glassLine }} />
          <Stat label="Xẻng" value={view.spades} />
          <Box sx={{ borderLeft: glassLine }} />
          <Stat label="Cua chưa tìm" value={crabsLeft(view)} />
        </Box>
      </Box>
      <Box sx={{ ...gamePanelSx, position: "absolute", right: GAME_EXIT_ROOM, top: 16, px: 2, py: 1, textAlign: "right" }}>
        <Clock state={state} />
        {state.leaderboard?.me && <Typography variant="caption" component="p">Hạng {state.leaderboard.me.rank} của lớp</Typography>}
      </Box>

      {note && !asking && <Typography role="status" variant="subtitle1" component="p" sx={{ ...gamePanelSx, position: "absolute", left: "50%", top: 16, transform: "translateX(-50%)", px: 2.5, py: 0.75, maxWidth: "min(44vw, 640px)", textAlign: "center" }}>{note}</Typography>}

      <Box sx={{ position: "absolute", left: "50%", bottom: 20, transform: "translateX(-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 0.75 }}>
        {cleared ? (
          <ErgButton size="large" autoFocus onClick={next} disabled={held} sx={{ px: 5, py: 1.25, typography: "h4", borderRadius: "999px" }}>Sang bãi số {view.level + 1}</ErgButton>
        ) : (
          <Box sx={{ display: "flex", gap: 1.5 }}>
            <ErgButton size="large" leadingIcon={<QuizIcon />} onMouseDown={keepFocus} onClick={() => rounds.open("SPADE")} disabled={held || asking} sx={{ px: 4, py: 1.25, typography: "h4", borderRadius: "999px" }}>{view.spades > 0 ? "Trả lời lấy thêm xẻng" : "Trả lời để lấy xẻng"}</ErgButton>
            <ErgButton size="large" variant="outlined" leadingIcon={<FlagIcon />} onMouseDown={keepFocus} aria-label="Cắm hoặc gỡ cờ ở ô đang chọn" onClick={() => act(cursor, true)} disabled={held || asking} sx={{ ...gamePanelSx, px: 3, borderRadius: "999px" }}>Cắm cờ</ErgButton>
          </Box>
        )}
        <Typography variant="caption" sx={{ color: "common.white", textShadow: "0 1px 4px rgba(0,0,0,.7)" }}>Chuột trái đào · chuột phải cắm cờ · phím: mũi tên, Space, F, Q</Typography>
      </Box>

      {rounds.card && <QuestionCard {...rounds.card} copy={DIG_ROUND_COPY} key={rounds.card.key} onSubmit={rounds.answer} onNext={rounds.next} />}
    </Box>
  );
}
