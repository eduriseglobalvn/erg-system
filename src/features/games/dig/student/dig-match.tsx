// One student's run in a room: the minefield, the keys, and the questions in the homework player.
import RadarIcon from "@mui/icons-material/Radar";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { visuallyHidden } from "@mui/utils";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { SKY } from "@/features/games/dig/engine/dig-draw";
import type { DigMark, DigStage } from "@/features/games/dig/engine/dig-stage";
import { MINE, beside, describeChange, describeSpot, isNext } from "@/features/games/dig/engine/dig-view";
import { startDig } from "@/features/games/dig/engine/start-dig";
import { DIG_GOAL, DIG_NAME, DIG_ROUND_COPY, DIG_STAGE_Z } from "@/features/games/dig/ui/dig-look";
import type { ClientMessage, DigData } from "@/features/games/game-types";
import { formatClock } from "@/features/games/hack/ui/hack-ui";
import { remainingMs, type RoomViewState } from "@/features/games/room-state";
import { glassLine } from "@/features/games/teacher/host/host-styles";
import { GAME_EXIT_ROOM } from "@/features/games/ui/game-exit";
import { QuestionCard } from "@/features/games/ui/question-card";
import { useNow } from "@/features/games/use-now";
import { useRounds } from "@/features/games/use-rounds";

/** After the chest the player looks at it for a moment; then the next field comes. */
const NEXT_AFTER_MS = 2600;
/** After a blast the player watches the flight back; then the question for a scan comes. */
const ASK_AFTER_BLAST_MS = 1300;
/** A key held down walks at this pace, not at the keyboard's. */
const STEP_EVERY_MS = 120;
/** A step the server never answered (a lost message) stops blocking the next one after this long. */
const STEP_UNANSWERED_MS = 1000;
/** A mouse click on a button of the HUD leaves the keyboard with the field. */
const keepFocus = (event: { preventDefault: () => void }) => event.preventDefault();
/** Up is towards the chest. */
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
  const [seen, setSeen] = useState(view);
  const [note, setNote] = useState<string | null>("Số dưới chân bạn cho biết có mấy quả mìn nằm sát bên. Số 0 là an toàn mọi phía.");
  /** What the screen reader says: what happened, and what lies around the player. */
  const [spoken, setSpoken] = useState("");
  const lastStep = useRef(0);
  const sentFrom = useRef<DigData | null>(null);
  const rounds = useRounds<"SCAN">(state, send);
  const held = state.phase !== "RUNNING" || state.connection !== "open";
  const asking = rounds.card !== null || rounds.waiting;

  if (seen !== view) {
    setSeen(view);
    const said = describeChange(seen, view);
    if (said) setNote(said);
    setSpoken(`${said ?? ""} ${describeSpot(view)}`.trim());
  }

  // The others on the same field; each keeps the colour of their place in the room.
  const me = state.me?.playerId;
  const marks = useMemo<DigMark[]>(
    () => state.digCrowd.flatMap((runner, index) => (runner.playerId === me || runner.level !== view.level ? [] : [{ at: runner.at, tint: index, name: runner.displayName }])),
    [state.digCrowd, me, view.level],
  );

  const stepTo = (cell: number) => {
    if (held || asking || view.done || cell < 0 || !isNext(view, cell)) return;
    if (view.cells[cell] === MINE) return setNote("Ô đó có mìn đã cắm cờ. Đi vòng qua nhé.");
    const now = performance.now();
    // One step at a time: the next one waits for the server's answer to the last, so it never starts from a stale square.
    if (now - lastStep.current < (sentFrom.current === view ? STEP_UNANSWERED_MS : STEP_EVERY_MS)) return;
    lastStep.current = now;
    sentFrom.current = view;
    send({ type: "dig.step", data: { to: cell } });
  };
  const click = useEffectEvent(stepTo);

  useEffect(() => {
    const parent = stageRef.current;
    if (!parent) return undefined;
    let live = true;
    const started = startDig(parent, { onStep: (cell) => click(cell) }, (next) => live && setKind(next));
    setStage(started);
    return () => {
      live = false;
      started.destroy();
      setStage(null);
    };
  }, []);
  useEffect(() => stage?.setView(view), [stage, view]);
  useEffect(() => stage?.setCrowd(marks), [stage, marks]);

  /** Uses a scan, or opens the question that brings one. */
  const scan = () => {
    if (held || asking || view.done) return;
    if (view.scans > 0) send({ type: "dig.scan", data: {} });
    else rounds.open("SCAN");
  };
  const onward = () => {
    if (!held && !asking && view.done) send({ type: "dig.next", data: {} });
  };

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    // The question card has its own keys, and so has any button or field that holds the focus.
    if (asking || held || event.ctrlKey || event.metaKey || event.altKey || (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable=true]"))) return;
    const arrow = ARROWS[event.code];
    if (arrow) stepTo(beside(view, arrow[0], arrow[1]));
    else if (event.code === "Space" || event.code === "Enter") {
      // A button that holds the focus takes these two keys itself.
      if (event.repeat || (event.target instanceof HTMLElement && event.target.closest("button, a"))) return;
      if (view.done) onward();
      else if (event.code === "Space") scan();
    } else return;
    event.preventDefault();
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  // A blast is followed by a question: a right answer brings a scan for the next try.
  const known = useRef({ level: view.level, blasts: view.blasts });
  const askForScan = useEffectEvent(() => {
    if (!held && !asking && !view.done) rounds.open("SCAN");
  });
  useEffect(() => {
    const before = known.current;
    known.current = { level: view.level, blasts: view.blasts };
    if (view.level !== before.level || view.blasts <= before.blasts) return undefined;
    const timer = window.setTimeout(askForScan, ASK_AFTER_BLAST_MS);
    return () => window.clearTimeout(timer);
  }, [view.level, view.blasts]);

  // After the chest the next field comes by itself.
  const finished = view.done && !asking && !held;
  const moveOn = useEffectEvent(onward);
  useEffect(() => {
    if (!finished) return undefined;
    const timer = window.setTimeout(moveOn, NEXT_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [finished]);

  const rowsLeft = Math.floor(view.at / view.cols);
  return (
    <Box sx={{ position: "fixed", inset: 0, zIndex: DIG_STAGE_Z, overflow: "hidden", userSelect: "none", WebkitUserSelect: "none", background: SKY }}>
      <Box ref={stageRef} role="application" aria-label={`Bãi ${view.level}, rộng ${view.cols} ô, dài ${view.rows} hàng. ${DIG_GOAL} Mũi tên để đi từng ô, Space dùng máy dò.`} sx={{ position: "absolute", inset: 0 }} />
      <Typography aria-live="polite" sx={visuallyHidden}>{spoken}</Typography>

      <Box component="section" aria-label="Điểm và máy dò" sx={{ ...gamePanelSx, position: "absolute", left: 16, top: 16, px: 2, py: 1.25 }}>
        <Typography variant="caption" component="p">{DIG_NAME} · Bãi {view.level}{kind === "2d" ? " · bản 2D" : ""}</Typography>
        <Box sx={{ display: "flex", gap: 2, mt: 0.5 }}>
          <Stat label="Điểm" value={view.score} />
          <Box sx={{ borderLeft: glassLine }} />
          <Stat label="Máy dò" value={view.scans} />
          <Box sx={{ borderLeft: glassLine }} />
          <Stat label="Lần nổ" value={view.blasts} />
        </Box>
        <Typography variant="caption" component="p" sx={{ mt: 0.5 }}>{view.done ? `Về thứ ${view.place} ở bãi này` : `Còn ${rowsLeft} hàng nữa tới rương`}</Typography>
      </Box>
      <Box sx={{ ...gamePanelSx, position: "absolute", right: GAME_EXIT_ROOM, top: 16, px: 2, py: 1, textAlign: "right" }}>
        <Clock state={state} />
        {state.leaderboard?.me && <Typography variant="caption" component="p">Hạng {state.leaderboard.me.rank} của lớp</Typography>}
        {marks.length > 0 && <Typography variant="caption" component="p">{marks.length} bạn cùng bãi</Typography>}
      </Box>

      {!asking && (
        <Box sx={{ ...gamePanelSx, position: "absolute", left: "50%", top: 16, transform: "translateX(-50%)", px: 2.5, py: 0.75, maxWidth: "min(44vw, 640px)", textAlign: "center" }}>
          <Typography variant="subtitle1" component="p">{DIG_GOAL}</Typography>
          {note && <Typography role="status" variant="body2" component="p">{note}</Typography>}
        </Box>
      )}

      <Box sx={{ position: "absolute", left: "50%", bottom: 20, transform: "translateX(-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 0.75 }}>
        {view.done ? (
          <ErgButton size="large" autoFocus onClick={onward} disabled={held || asking} sx={{ px: 5, py: 1.25, typography: "h4", borderRadius: "999px" }}>Sang bãi {view.level + 1}</ErgButton>
        ) : (
          <ErgButton size="large" leadingIcon={<RadarIcon />} onMouseDown={keepFocus} onClick={scan} disabled={held || asking} sx={{ px: 4, py: 1.25, typography: "h4", borderRadius: "999px" }}>{view.scans > 0 ? `Dùng máy dò (còn ${view.scans})` : "Lấy máy dò (trả lời 1 câu)"}</ErgButton>
        )}
        <Typography variant="caption" sx={{ color: "common.white", textShadow: "0 1px 4px rgba(0,0,0,.7)" }}>Đi: phím mũi tên, hoặc bấm ô sáng cạnh bạn · Space: máy dò soi mìn quanh bạn</Typography>
      </Box>

      {rounds.card && <QuestionCard {...rounds.card} copy={DIG_ROUND_COPY} key={rounds.card.key} onSubmit={rounds.answer} onNext={rounds.next} />}
    </Box>
  );
}
