// One student's game in a room: the minefield, the keys, and the questions in the homework player.
import LightbulbIcon from "@mui/icons-material/Lightbulb";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { visuallyHidden } from "@mui/utils";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { SKY } from "@/features/games/dig/engine/dig-draw";
import type { DigStage } from "@/features/games/dig/engine/dig-stage";
import { HINT_NOTE, HOLE, LOCKED, MINE, describeCell, describeChange, middle, step } from "@/features/games/dig/engine/dig-view";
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

/** After a finished board the player looks at it for a moment; then the next board comes, or the question for its key. */
const NEXT_AFTER_MS = 1600;
/** A mouse click on a button of the HUD leaves the keyboard with the board. */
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
  const [cursor, setCursor] = useState(() => middle(view.cells, view.side));
  /** What the screen reader says: the square the keyboard moved to. */
  const [spoken, setSpoken] = useState("");
  const [seen, setSeen] = useState(view);
  const [note, setNote] = useState<string | null>(view.hint ? HINT_NOTE : null);
  /** The square of the mine in hand; -1 for none. */
  const [carried, setCarried] = useState(-1);
  /** The player asked for a hint without a key: it is bought as soon as a right answer brings one. */
  const wantsHint = useRef(false);
  const rounds = useRounds<"UNLOCK">(state, send);
  const held = state.phase !== "RUNNING" || state.connection !== "open";
  const asking = rounds.card !== null || rounds.waiting;

  if (seen !== view) {
    setSeen(view);
    const said = describeChange(seen, view);
    if (said) setNote(said);
    // A new board has other squares than where the cursor stood.
    if (seen.level !== view.level) setCursor(middle(view.cells, view.side));
    // The mine in hand may be gone: a new board, or a move the server did not take.
    if (carried >= 0 && view.cells[carried] !== MINE) setCarried(-1);
  }

  const act = (cell: number, back: boolean) => {
    if (held || asking || view.done) return;
    if (back || cell === carried) return setCarried(-1);
    const value = view.cells[cell];
    if (value === undefined || value === HOLE) return;
    if (value === LOCKED) return setNote("Quả mìn có ổ khoá không dời được. Hãy dời những quả khác.");
    if (value === MINE) {
      setSpoken("Đã nhấc quả mìn lên. Chọn một ô để đặt xuống.");
      return setCarried(cell);
    }
    if (carried < 0) return setNote("Bấm vào một quả mìn để nhấc nó lên trước đã.");
    send({ type: "dig.move", data: { from: carried, to: cell } });
    setCarried(-1);
  };
  const pick = useEffectEvent(act);
  const hover = useEffectEvent((cell: number) => {
    if (cell >= 0) setCursor(cell);
  });

  useEffect(() => {
    const parent = stageRef.current;
    if (!parent) return undefined;
    let live = true;
    const started = startDig(parent, { onPick: (cell, back) => pick(cell, back), onHover: (cell) => hover(cell) }, (next) => live && setKind(next));
    setStage(started);
    return () => {
      live = false;
      started.destroy();
      setStage(null);
    };
  }, []);
  useEffect(() => stage?.setView(view, carried), [stage, view, carried]);
  useEffect(() => stage?.setCursor(cursor), [stage, cursor]);

  const hint = () => {
    if (held || asking || view.done) return;
    if (view.hint) return setNote(HINT_NOTE);
    setCarried(-1);
    if (view.keys > 0) return void send({ type: "dig.hint", data: {} });
    wantsHint.current = true;
    rounds.open("UNLOCK");
  };
  /** The next board for a key, or the question that brings the key. */
  const onward = () => {
    if (held || asking || !view.done) return;
    if (view.keys > 0) send({ type: "dig.next", data: {} });
    else rounds.open("UNLOCK");
  };

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    // The question card has its own keys, and so has any button or field that holds the focus.
    if (asking || held || event.ctrlKey || event.metaKey || event.altKey || (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable=true]"))) return;
    const arrow = ARROWS[event.code];
    if (arrow) {
      const to = step(view.cells, view.side, cursor, arrow[0], arrow[1]);
      setCursor(to);
      setSpoken(describeCell(view, to));
    } else if (event.code === "Space" || event.code === "Enter") {
      // A button that holds the focus takes these two keys itself.
      if (event.repeat || (event.target instanceof HTMLElement && event.target.closest("button, a"))) return;
      if (view.done) onward();
      else act(cursor, false);
    } else if (event.code === "Escape" && carried >= 0) setCarried(-1);
    else if (event.code === "KeyH") hint();
    else return;
    event.preventDefault();
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  // A key that came for a hint buys it; on a finished board it is kept for the next one.
  const buyHint = useEffectEvent(() => {
    if (!wantsHint.current) return;
    wantsHint.current = false;
    if (!view.done && !view.hint) send({ type: "dig.hint", data: {} });
  });
  useEffect(() => {
    if (view.keys > 0 && !asking && !held) buyHint();
  }, [view.keys, asking, held]);

  // A finished board moves on by itself: to the next one with a key, to the question without, also after a wrong answer.
  const finished = view.done && !asking && !held;
  const moveOn = useEffectEvent(onward);
  useEffect(() => {
    if (!finished) return undefined;
    const timer = window.setTimeout(moveOn, NEXT_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [finished, view.keys, rounds.paid?.no]);

  return (
    <Box sx={{ position: "fixed", inset: 0, zIndex: DIG_STAGE_Z, overflow: "hidden", userSelect: "none", WebkitUserSelect: "none", background: SKY }}>
      <Box ref={stageRef} role="application" aria-label={`Màn ${view.level}, bàn ${view.side} hàng ${view.side} cột. ${DIG_GOAL}. Mũi tên chọn ô, Space nhấc mìn lên hoặc đặt xuống, Esc trả mìn về chỗ, H xin gợi ý.`} sx={{ position: "absolute", inset: 0 }} />
      <Typography aria-live="polite" sx={visuallyHidden}>{spoken}</Typography>

      <Box component="section" aria-label="Điểm và chìa khoá" sx={{ ...gamePanelSx, position: "absolute", left: 16, top: 16, px: 2, py: 1.25 }}>
        <Typography variant="caption" component="p">{DIG_NAME} · Màn {view.level}{kind === "2d" ? " · bản 2D" : ""}</Typography>
        <Box sx={{ display: "flex", gap: 2, mt: 0.5 }}>
          <Stat label="Điểm" value={view.score} />
          <Box sx={{ borderLeft: glassLine }} />
          <Stat label="Ô còn sai" value={view.wrong} />
          <Box sx={{ borderLeft: glassLine }} />
          <Stat label="Chìa khoá" value={view.keys} />
        </Box>
        <Typography variant="caption" component="p" sx={{ mt: 0.5 }}>Đã dời {view.moves} bước · xong trong {view.par} bước được thưởng đủ</Typography>
      </Box>
      <Box sx={{ ...gamePanelSx, position: "absolute", right: GAME_EXIT_ROOM, top: 16, px: 2, py: 1, textAlign: "right" }}>
        <Clock state={state} />
        {state.leaderboard?.me && <Typography variant="caption" component="p">Hạng {state.leaderboard.me.rank} của lớp</Typography>}
      </Box>

      {!asking && (
        <Box sx={{ ...gamePanelSx, position: "absolute", left: "50%", top: 16, transform: "translateX(-50%)", px: 2.5, py: 0.75, maxWidth: "min(44vw, 640px)", textAlign: "center" }}>
          <Typography variant="subtitle1" component="p">{DIG_GOAL}</Typography>
          {note && <Typography role="status" variant="body2" component="p">{note}</Typography>}
        </Box>
      )}

      <Box sx={{ position: "absolute", left: "50%", bottom: 20, transform: "translateX(-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 0.75 }}>
        {view.done ? (
          <ErgButton size="large" autoFocus onClick={onward} disabled={held || asking} sx={{ px: 5, py: 1.25, typography: "h4", borderRadius: "999px" }}>{view.keys > 0 ? `Sang màn ${view.level + 1}` : `Trả lời 1 câu để mở màn ${view.level + 1}`}</ErgButton>
        ) : (
          <ErgButton size="large" leadingIcon={<LightbulbIcon />} onMouseDown={keepFocus} onClick={hint} disabled={held || asking || view.hint !== null} sx={{ px: 4, py: 1.25, typography: "h4", borderRadius: "999px" }}>{view.hint ? "Gợi ý đang hiện trên bàn" : view.keys > 0 ? "Gợi ý (dùng 1 chìa khoá)" : "Gợi ý (trả lời 1 câu)"}</ErgButton>
        )}
        <Typography variant="caption" sx={{ color: "common.white", textShadow: "0 1px 4px rgba(0,0,0,.7)" }}>Bấm quả mìn để nhấc lên, bấm ô muốn đặt · phím: mũi tên, Space, Esc, H</Typography>
      </Box>

      {rounds.card && <QuestionCard {...rounds.card} copy={DIG_ROUND_COPY} key={rounds.card.key} onSubmit={rounds.answer} onNext={rounds.next} />}
    </Box>
  );
}
