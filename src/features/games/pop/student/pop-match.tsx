// The running match of one student: the maze on the whole screen, the HUD over it, and the questions in the homework
// player. Questions never come while the student is running: only at the station before a round and while caught.
import DirectionsRunIcon from "@mui/icons-material/DirectionsRun";
import OpenWithIcon from "@mui/icons-material/OpenWith";
import ShieldIcon from "@mui/icons-material/Shield";
import WaterDropIcon from "@mui/icons-material/WaterDrop";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";

import { chosenPet } from "@/features/games/climb/student/chosen-pet";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import type { ClientMessage, PlayerState } from "@/features/games/game-types";
import { formatClock } from "@/features/games/hack/ui/hack-ui";
import { phaseAt, ranked, seatColor, type PopTable } from "@/features/games/pop/engine/pop-model";
import { startPop, type PopGame } from "@/features/games/pop/engine/start-pop";
import { POP_ROUND_COPY, type PopRound } from "@/features/games/pop/ui/pop-copy";
import { remainingMs, type RoomViewState } from "@/features/games/room-state";
import { alertColor, glassLine } from "@/features/games/teacher/host/host-styles";
import { GAME_EXIT_ROOM } from "@/features/games/ui/game-exit";
import { QuestionCard } from "@/features/games/ui/question-card";
import { useNow } from "@/features/games/use-now";
import { useRounds } from "@/features/games/use-rounds";

/** The clock turns yellow for the last seconds. */
const HURRY_MS = 30_000;
/** No new question is fetched when the station is about to close: there is no time left to read it. */
const LAST_CALL_MS = 4_000;
/** A table that did not arrive (the message came before this screen) is asked for again. */
const ASK_AGAIN_MS = 1_500;

/** Takes the maze's own messages of the room. */
export type PopMailbox = { receive: (type: string, data: unknown) => void };

function Clock({ state }: { state: RoomViewState }) {
  const left = remainingMs(state, useNow(250));
  return <Typography role="timer" aria-label="Thời gian còn lại của trận" variant="h4" component="p" sx={{ fontVariantNumeric: "tabular-nums", color: left < HURRY_MS ? alertColor : undefined }}>{formatClock(left)}</Typography>;
}

function Power({ label, value, children }: { label: string; value: ReactNode; children: ReactNode }) {
  return (
    <Box role="img" aria-label={`${label}: ${String(value)}`} title={label} sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, px: 1, py: 0.25, borderRadius: "999px", border: glassLine, bgcolor: "rgba(255,255,255,.12)", typography: "subtitle2", fontVariantNumeric: "tabular-nums" }}>
      {children}
      {value}
    </Box>
  );
}

type PopMatchProps = { ref: Ref<PopMailbox>; state: RoomViewState; me: PlayerState; send: (message: ClientMessage) => boolean };

export function PopMatch({ ref, state, me, send }: PopMatchProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [game, setGame] = useState<PopGame | null>(null);
  /** The table object is the game's own and changes in place: `seen` counts the changes the HUD shows. */
  const [board, setBoard] = useState<{ table: PopTable; seen: number } | null>(null);
  const [pet] = useState(chosenPet);
  const rounds = useRounds<PopRound>(state, send);
  const now = useNow(250);

  const online = state.connection === "open";
  const held = state.phase !== "RUNNING" || !online;
  const meId = me.playerId;

  // The server's game clock, the same for everybody at the table; pauses move its zero on.
  const zero = useRef(0);
  useEffect(() => {
    zero.current = state.clockZero - state.clockOffsetMs;
  });
  const post = useEffectEvent((message: ClientMessage) => send(message));
  useEffect(() => {
    if (!stageRef.current) return undefined;
    const started = startPop(stageRef.current, {
      me: meId,
      clock: () => Date.now() - zero.current,
      send: (message) => post(message),
      onChange: (table) => setBoard((last) => ({ table, seen: (last?.seen ?? 0) + 1 })),
    });
    setGame(started);
    return () => {
      setGame(null);
      started.destroy();
    };
  }, [meId]);
  useImperativeHandle(ref, () => ({ receive: (type, data) => game?.receive(type, data) }), [game]);

  // The whole table: once the game can take it, after every reconnect, and again while none has come.
  const missing = board === null;
  useEffect(() => {
    if (!game || !online) return undefined;
    post({ type: "pop.sync", data: {} });
    if (!missing) return undefined;
    const again = window.setInterval(() => post({ type: "pop.sync", data: {} }), ASK_AGAIN_MS);
    return () => window.clearInterval(again);
  }, [game, online, missing]);

  const table = board?.table ?? null;
  const mine = table?.pawns.get(meId) ?? null;
  const phase = table && !held ? phaseAt(table.rules, now + state.clockOffsetMs - state.clockZero) : null;
  const down = mine !== null && mine.down > 0;

  // The others at the table see the PET the student chose on the waiting screen.
  const worn = mine?.look;
  useEffect(() => {
    if (pet && worn !== undefined && worn !== pet && online) post({ type: "pop.pet", data: { look: pet } });
  }, [pet, worn, online]);

  // Questions: while caught, and at the station. Leaving either puts the open question away.
  const asking = phase !== null && (down || phase.station);
  const fetching = phase !== null && (down || (phase.station && phase.leftMs > LAST_CALL_MS));
  const kind: PopRound = down ? "RESPAWN" : "STATION";
  const { card, waiting, paid } = rounds;
  const busy = card !== null || waiting;
  const answered = card?.outcome != null;
  const paidNo = paid?.no;
  const putAway = useEffectEvent(() => {
    // An answered question is closed on the server too, so the next set starts with a new one.
    if (answered) rounds.next();
    rounds.cancel();
  });
  const fetch = useEffectEvent(() => rounds.open(kind));
  useEffect(() => {
    if (!asking) {
      if (busy || paidNo !== undefined) putAway();
    } else if (fetching && !busy) fetch();
  }, [asking, fetching, busy, paidNo, kind]);

  const steering = phase !== null && !phase.station && !down && card === null;
  useEffect(() => game?.control(steering), [game, steering]);
  useEffect(() => game?.pause(held), [game, held]);

  const list = table ? ranked(table) : [];
  const backIn = mine && table ? Math.max(0, Math.ceil((mine.down - (now + state.clockOffsetMs - state.clockZero)) / 1000)) : 0;
  const note = !phase ? null
    : down ? `Bị nhốt trong bong bóng! Trả lời đúng để thoát ngay · tự thoát sau ${backIn} giây`
    : phase.station ? `Trạm tiếp sức · vào mê cung sau ${Math.ceil(phase.leftMs / 1000)} giây`
    : phase.leftMs <= 10_000 ? `Hiệp này còn ${Math.ceil(phase.leftMs / 1000)} giây` : null;

  return (
    <Box sx={{ position: "absolute", inset: 0, overflow: "hidden", userSelect: "none", WebkitUserSelect: "none" }}>
      <Box ref={stageRef} sx={{ position: "absolute", inset: 0 }} />

      {mine && phase && (
        <Box sx={{ ...gamePanelSx, position: "absolute", left: 16, top: 16, px: 2, py: 1, minWidth: 190 }}>
          <Typography variant="caption" component="p">Hiệp {phase.round + 1} · Bàn {table?.table}</Typography>
          <Typography variant="h4" component="p" aria-label={`Điểm của bạn: ${mine.score}`} sx={{ fontVariantNumeric: "tabular-nums" }}>{mine.score} điểm</Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mt: 0.5 }}>
            <Power label="Số bóng nước thả cùng lúc" value={mine.kernels}><WaterDropIcon fontSize="small" /></Power>
            <Power label="Tầm nước (số ô)" value={mine.reach}><OpenWithIcon fontSize="small" /></Power>
            <Power label="Tốc độ" value={mine.speed + 1}><DirectionsRunIcon fontSize="small" /></Power>
            {mine.shield && <Power label="Khiên" value="có"><ShieldIcon fontSize="small" /></Power>}
          </Box>
        </Box>
      )}

      <Box sx={{ ...gamePanelSx, position: "absolute", right: GAME_EXIT_ROOM, top: 16, px: 2, py: 1, minWidth: 200 }}>
        <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 2 }}>
          <Clock state={state} />
          {state.leaderboard?.me && <Typography variant="caption" component="p">Hạng {state.leaderboard.me.rank} cả lớp</Typography>}
        </Box>
        <Box component="ol" aria-label="Điểm các bạn cùng bàn" sx={{ m: 0, mt: 0.5, p: 0, listStyle: "none", borderTop: glassLine, pt: 0.5 }}>
          {list.map((pawn) => (
            <Box component="li" key={pawn.id} sx={{ display: "flex", alignItems: "center", gap: 1, typography: pawn.id === meId ? "subtitle2" : "body2", opacity: pawn.away ? 0.5 : 1 }}>
              <Box component="span" aria-hidden sx={{ flex: "none", width: 10, height: 10, borderRadius: "50%", bgcolor: seatColor(pawn.seat) }} />
              <Box component="span" sx={{ flex: 1, minWidth: 0, maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{pawn.name}{pawn.away ? " (mất mạng)" : pawn.down > 0 ? " (trong bong bóng)" : ""}</Box>
              <Box component="span" sx={{ fontVariantNumeric: "tabular-nums" }}>{pawn.score}</Box>
            </Box>
          ))}
        </Box>
      </Box>

      {phase && !phase.station && !down && (
        <Typography variant="caption" sx={{ ...gamePanelSx, position: "absolute", left: "50%", bottom: 16, transform: "translateX(-50%)", px: 2, py: 0.5, whiteSpace: "nowrap" }}>
          Phím mũi tên hoặc W A S D để đi · Space để thả bóng nước
        </Typography>
      )}
      {!table && <Typography role="status" sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "common.white" }}>Đang dựng mê cung…</Typography>}

      {card && <QuestionCard {...card} quick copy={POP_ROUND_COPY} key={card.key} onSubmit={rounds.answer} onNext={rounds.next} />}
      {asking && !card && (
        <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", bgcolor: "rgba(12,20,44,.45)" }}>
          <Typography role="status" variant="h4" component="p" sx={{ ...gamePanelSx, px: 4, py: 2 }}>{waiting ? "Đang lấy câu hỏi…" : down ? "Chờ thoát bong bóng…" : "Sẵn sàng! Sắp vào mê cung…"}</Typography>
        </Box>
      )}
      {note && (
        <Typography role="timer" variant="subtitle1" component="p" sx={{ ...gamePanelSx, position: "absolute", left: "50%", top: 6, transform: "translateX(-50%)", px: 2.5, py: 0.5, whiteSpace: "nowrap", zIndex: 1 }}>{note}</Typography>
      )}
    </Box>
  );
}
