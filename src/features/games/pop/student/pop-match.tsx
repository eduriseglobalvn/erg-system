// The running match of one student: the maze on the whole screen, the HUD around it, and the questions in the homework
// player. A question never comes while the student is running: only in a bubble and at a golden chest.
import DirectionsRunIcon from "@mui/icons-material/DirectionsRun";
import OpenWithIcon from "@mui/icons-material/OpenWith";
import WaterDropIcon from "@mui/icons-material/WaterDrop";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";

import { chosenPet } from "@/features/games/climb/student/chosen-pet";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import type { ClientMessage, PlayerState } from "@/features/games/game-types";
import { formatClock } from "@/features/games/hack/ui/hack-ui";
import { held, pawnAtSeat, phaseAt, ranked, seatColor, type PopNote, type PopPawn, type PopTable } from "@/features/games/pop/engine/pop-model";
import { THEMES, themeNo } from "@/features/games/pop/engine/pop-theme";
import { startPop, type PopGame } from "@/features/games/pop/engine/start-pop";
import { POP_ITEM_NAME, POP_ROUND_COPY, POP_RULES_SHORT, type PopRound } from "@/features/games/pop/ui/pop-copy";
import { PopRuleIcon } from "@/features/games/pop/ui/pop-rule-icon";
import { remainingMs, type RoomViewState } from "@/features/games/room-state";
import { alertColor, glassLine } from "@/features/games/teacher/host/host-styles";
import { QuestionCard } from "@/features/games/ui/question-card";
import { useNow } from "@/features/games/use-now";
import { useRounds } from "@/features/games/use-rounds";

/** The clock turns yellow for the last seconds. */
const HURRY_MS = 30_000;
/** A table that did not arrive (the message came before this screen) is asked for again. */
const ASK_AGAIN_MS = 1_500;
/** How long a line about what just happened to the student stays in the middle of the screen. */
const FLASH_MS = 2_600;
const FEED_LINES = 4;
/** Width of the panel beside the maze: clock, score, the table and how to play. */
const SIDE = 300;
const GOOD = "hsl(140, 70%, 66%)";

/** Takes the maze's own messages of the room. */
export type PopMailbox = { receive: (type: string, data: unknown) => void };

type Flash = { no: number; text: string; good: boolean };

/**
 * What a note means to this student (a line in the middle of the screen, or none) and to the table (a line of the feed).
 * `owed`: the student's bubble is a rival's, so a right answer pays.
 */
function tell(note: PopNote, table: PopTable, me: string, owed: boolean): { flash: Omit<Flash, "no"> | null; line: string } {
  const who = pawnAtSeat(table, note.seat);
  const by = note.by >= 0 ? pawnAtSeat(table, note.by) : undefined;
  const name = who?.name ?? "Một bạn";
  const mine = who?.id === me;
  switch (note.what) {
    case "trap":
      // The question that comes up says it; no line over it.
      if (mine) return { flash: null, line: by ? `${by.name} nhốt bạn` : "Bạn bị nhốt" };
      if (by?.id === me) return { flash: { good: true, text: `Nhốt được ${name}! +50 điểm` }, line: `Bạn nhốt ${name}` };
      return { flash: null, line: by ? `${by.name} nhốt ${name}` : `${name} bị nhốt` };
    case "free":
      return { flash: mine ? { good: true, text: owed ? "Trả lời đúng: thoát ra! +30 điểm" : "Trả lời đúng: thoát ra!" } : null, line: `${mine ? "Bạn" : name} thoát khỏi bong bóng` };
    case "soak":
      return { flash: mine ? { good: false, text: "Ướt sũng! Về góc sân, mất 1 sức mạnh" } : null, line: `${mine ? "Bạn" : name} ướt sũng` };
    case "chest":
      if (!mine) return { flash: null, line: `${name} mở hòm vàng` };
      return note.item
        ? { flash: { good: true, text: `Hòm vàng: +30 điểm, ${POP_ITEM_NAME[note.item]}` }, line: "Bạn mở hòm vàng" }
        : { flash: { good: false, text: "Hòm vàng: trả lời sai, chưa có quà" }, line: "Bạn mở hòm vàng" };
  }
}

function Clock({ state }: { state: RoomViewState }) {
  const left = remainingMs(state, useNow(250));
  return <Typography role="timer" aria-label="Thời gian còn lại của trận" variant="h4" component="p" sx={{ fontVariantNumeric: "tabular-nums", color: left < HURRY_MS ? alertColor : undefined }}>{formatClock(left)}</Typography>;
}

function Power({ label, value, children }: { label: string; value: ReactNode; children: ReactNode }) {
  return (
    <Box aria-label={`${label}: ${String(value)}`} sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, px: 1, py: 0.25, borderRadius: "999px", border: glassLine, bgcolor: "rgba(255,255,255,.12)", typography: "caption", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
      {children}
      {label} {value}
    </Box>
  );
}

const stateOf = (pawn: PopPawn) => (pawn.away ? " (mất mạng)" : pawn.trap > 0 ? " (trong bong bóng)" : pawn.down > 0 ? " (ướt sũng)" : pawn.chest ? " (mở hòm vàng)" : "");

type PopMatchProps = { ref: Ref<PopMailbox>; state: RoomViewState; me: PlayerState; send: (message: ClientMessage) => boolean };

export function PopMatch({ ref, state, me, send }: PopMatchProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [game, setGame] = useState<PopGame | null>(null);
  /** The table object is the game's own and changes in place: `seen` counts the changes the HUD shows. */
  const [board, setBoard] = useState<{ table: PopTable; seen: number } | null>(null);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [feed, setFeed] = useState<{ no: number; text: string }[]>([]);
  /** Until the first balloon the hint says how to drop one. */
  const [dropped, setDropped] = useState(false);
  const [pet] = useState(chosenPet);
  const rounds = useRounds<PopRound>(state, send);
  const now = useNow(250);

  const online = state.connection === "open";
  const stopped = state.phase !== "RUNNING" || !online;
  const meId = me.playerId;

  // The server's game clock, the same for everybody at the table; pauses move its zero on.
  const zero = useRef(0);
  useEffect(() => {
    zero.current = state.clockZero - state.clockOffsetMs;
  });
  const post = useEffectEvent((message: ClientMessage) => send(message));
  const noteNo = useRef(0);
  const owed = useRef(false);
  const noted = useEffectEvent((note: PopNote, table: PopTable) => {
    // The server names who trapped a player only when that rival was paid for it; then the way out pays too.
    if (note.what === "trap" && pawnAtSeat(table, note.seat)?.id === meId) owed.current = note.by >= 0;
    const { flash: mine, line } = tell(note, table, meId, owed.current);
    // Two notes of one message come in the same millisecond: a clock would give them the same key.
    const no = ++noteNo.current;
    if (mine) setFlash({ ...mine, no });
    setFeed((last) => [...last, { no, text: line }].slice(-FEED_LINES));
  });
  useEffect(() => {
    if (!stageRef.current) return undefined;
    const started = startPop(stageRef.current, {
      me: meId,
      clock: () => Date.now() - zero.current,
      send: (message) => {
        if (message.type === "pop.drop") setDropped(true);
        return post(message);
      },
      onChange: (table) => setBoard((last) => ({ table, seen: (last?.seen ?? 0) + 1 })),
      onNote: (note, table) => noted(note, table),
    });
    setGame(started);
    return () => {
      setGame(null);
      started.destroy();
    };
  }, [meId]);
  useImperativeHandle(ref, () => ({ receive: (type, data) => game?.receive(type, data) }), [game]);

  const flashNo = flash?.no;
  useEffect(() => {
    if (flashNo === undefined) return undefined;
    const timer = window.setTimeout(() => setFlash(null), FLASH_MS);
    return () => window.clearTimeout(timer);
  }, [flashNo]);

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
  const gameNow = now + state.clockOffsetMs - state.clockZero;
  const phase = table && !stopped ? phaseAt(table.rules, gameNow) : null;
  const trapped = mine !== null && mine.trap > 0;
  const soaked = mine !== null && mine.down > 0;
  const atChest = mine !== null && mine.chest;

  // The others at the table see the PET the student chose on the waiting screen.
  const worn = mine?.look;
  useEffect(() => {
    if (pet && worn !== undefined && worn !== pet && online) post({ type: "pop.pet", data: { look: pet } });
  }, [pet, worn, online]);

  // A question belongs to a bubble or a chest. After a wrong answer its explanation stays while the student dries.
  const { card, waiting, paid } = rounds;
  const busy = card !== null || waiting;
  const answered = card?.outcome != null;
  const wanted = phase !== null && (trapped || atChest);
  const asking = wanted || (phase !== null && soaked && answered);
  const kind: PopRound = atChest ? "CHEST" : "RESPAWN";
  const paidNo = paid?.no;
  const putAway = useEffectEvent(() => {
    // An answered question is closed on the server too, so the next one is new.
    if (answered) rounds.next();
    rounds.cancel();
  });
  const fetch = useEffectEvent(() => rounds.open(kind));
  useEffect(() => {
    if (!asking) {
      if (busy || paidNo !== undefined) putAway();
    } else if (wanted && !busy) fetch();
  }, [asking, wanted, busy, paidNo, kind]);

  const steering = phase !== null && !phase.intro && mine !== null && !held(mine) && card === null;
  useEffect(() => game?.control(steering), [game, steering]);
  useEffect(() => game?.pause(stopped), [game, stopped]);

  const list = table ? ranked(table) : [];
  const seconds = (until: number) => Math.max(0, Math.ceil((until - gameNow) / 1000));
  const note = !phase || !mine ? null
    : trapped ? `Bị nhốt! Trả lời đúng để thoát · bong bóng vỡ sau ${seconds(mine.trap)} giây`
    : atChest ? "Hòm vàng · không ai nhốt được bạn trong lúc trả lời"
    : soaked ? `Ướt sũng! Chơi lại sau ${seconds(mine.down)} giây`
    : phase.rain ? `Mưa bóng nước! Hiệp này còn ${Math.ceil(phase.leftMs / 1000)} giây` : null;

  return (
    <Box sx={{ position: "absolute", inset: 0, overflow: "hidden", userSelect: "none", WebkitUserSelect: "none" }}>
      {/* The maze has the screen left of the side panel to itself: nothing is ever drawn over a player. */}
      <Box ref={stageRef} sx={{ position: "absolute", inset: 0, right: SIDE }} />

      <Box component="aside" aria-label="Bảng điểm và cách chơi" sx={{ ...gamePanelSx, borderRadius: 0, border: 0, position: "absolute", top: 0, right: 0, bottom: 0, width: SIDE, px: 2, pt: 1.5, pb: 1.5, display: "flex", flexDirection: "column", gap: 1.5, overflow: "hidden" }}>
        <Box sx={{ pr: 6 }}>
          <Clock state={state} />
          {phase && <Typography variant="caption" component="p">Hiệp {phase.round + 1} · {THEMES[themeNo(phase.round)].name} · Bàn {table?.table}</Typography>}
        </Box>

        {mine && (
          <Box sx={{ borderTop: glassLine, pt: 1 }}>
            <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 1 }}>
              <Typography variant="h4" component="p" aria-label={`Điểm của bạn: ${mine.score}`} sx={{ fontVariantNumeric: "tabular-nums" }}>{mine.score} điểm</Typography>
              {state.leaderboard?.me && <Typography variant="caption" component="p">Hạng {state.leaderboard.me.rank} cả lớp</Typography>}
            </Box>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mt: 0.5 }}>
              <Power label="Bóng" value={mine.kernels}><WaterDropIcon fontSize="small" /></Power>
              <Power label="Tầm" value={`${mine.reach} ô`}><OpenWithIcon fontSize="small" /></Power>
              <Power label="Tốc độ" value={mine.speed + 1}><DirectionsRunIcon fontSize="small" /></Power>
            </Box>
          </Box>
        )}

        <Box component="ol" aria-label="Điểm các bạn cùng bàn" sx={{ m: 0, p: 0, listStyle: "none", borderTop: glassLine, pt: 1 }}>
          {list.map((pawn) => (
            <Box component="li" key={pawn.id} sx={{ display: "flex", alignItems: "center", gap: 1, typography: pawn.id === meId ? "subtitle2" : "body2", opacity: pawn.away ? 0.5 : 1 }}>
              <Box component="span" aria-hidden sx={{ flex: "none", width: 10, height: 10, borderRadius: "50%", bgcolor: seatColor(pawn.seat) }} />
              <Box component="span" sx={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{pawn.id === meId ? `${pawn.name} (bạn)` : pawn.name}{stateOf(pawn)}</Box>
              <Box component="span" sx={{ fontVariantNumeric: "tabular-nums" }}>{pawn.score}</Box>
            </Box>
          ))}
        </Box>

        <Box sx={{ borderTop: glassLine, pt: 1 }}>
          <Typography variant="overline" component="h2">Cách chơi</Typography>
          <Box component="ul" sx={{ m: 0, p: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 0.75 }}>
            {POP_RULES_SHORT.map((text, no) => (
              <Typography component="li" variant="body2" key={text} sx={{ display: "flex", alignItems: "flex-start", gap: 1, "& svg": { flex: "none", fontSize: "1.25rem" } }}>
                <PopRuleIcon no={no} />
                {text}
              </Typography>
            ))}
          </Box>
        </Box>

        {feed.length > 0 && (
          <Box component="ul" aria-label="Vừa xảy ra ở bàn" sx={{ m: 0, mt: "auto", p: 0, pt: 1, listStyle: "none", borderTop: glassLine, display: "flex", flexDirection: "column", gap: 0.25 }}>
            {feed.map(({ no, text }) => <Typography component="li" variant="caption" key={no}>{text}</Typography>)}
          </Box>
        )}
      </Box>

      <Box sx={{ position: "absolute", inset: 0, right: SIDE, pointerEvents: "none" }}>
        {phase && !phase.intro && mine && !held(mine) && !dropped && (
          <Typography variant="subtitle1" sx={{ ...gamePanelSx, borderColor: alertColor, position: "absolute", left: "50%", bottom: 8, transform: "translateX(-50%)", px: 2, py: 0.5, whiteSpace: "nowrap" }}>
            Nhấn Space để thả bóng nước, rồi chạy khỏi các ô nhấp nháy xanh
          </Typography>
        )}
        {note && (
          <Typography role="timer" variant="subtitle1" component="p" sx={{ ...gamePanelSx, position: "absolute", left: "50%", top: 6, transform: "translateX(-50%)", px: 2.5, py: 0.5, whiteSpace: "nowrap", zIndex: 1 }}>{note}</Typography>
        )}
        {flash && (
          <Typography role="status" key={flash.no} variant="h3" component="p" sx={{ ...gamePanelSx, position: "absolute", left: "50%", top: 56, transform: "translateX(-50%)", px: 3, py: 1, whiteSpace: "nowrap", zIndex: 2, color: flash.good ? GOOD : alertColor, borderColor: flash.good ? GOOD : alertColor }}>{flash.text}</Typography>
        )}
      </Box>
      {!table && <Typography role="status" sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "common.white" }}>Đang dựng mê cung…</Typography>}

      {phase?.intro && table && (
        <Box sx={{ position: "absolute", inset: 0, right: SIDE, display: "grid", placeItems: "center", bgcolor: "rgba(12,20,44,.45)" }}>
          <Box role="status" sx={{ ...gamePanelSx, px: 4, py: 2.5, maxWidth: "min(560px, 92%)" }}>
            <Typography variant="h3" component="p">Hiệp {phase.round + 1} · {THEMES[themeNo(phase.round)].name}</Typography>
            {table.best && <Typography variant="subtitle1" component="p" sx={{ color: alertColor }}>Hiệp trước {table.best} ghi nhiều điểm nhất</Typography>}
            <Box component="ul" sx={{ m: 0, mt: 1.5, p: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 1 }}>
              {POP_RULES_SHORT.map((text, no) => (
                <Typography component="li" variant="subtitle1" key={text} sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <PopRuleIcon no={no} />
                  {text}
                </Typography>
              ))}
            </Box>
            <Typography variant="h4" component="p" sx={{ mt: 1.5, textAlign: "center", color: alertColor, fontVariantNumeric: "tabular-nums" }}>Bắt đầu sau {Math.ceil(phase.leftMs / 1000)}</Typography>
          </Box>
        </Box>
      )}

      {card && <QuestionCard {...card} quick copy={POP_ROUND_COPY} key={card.key} onSubmit={rounds.answer} onNext={rounds.next} />}
      {wanted && !card && (
        <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", bgcolor: "rgba(12,20,44,.45)" }}>
          <Typography role="status" variant="h4" component="p" sx={{ ...gamePanelSx, px: 4, py: 2 }}>Đang lấy câu hỏi…</Typography>
        </Box>
      )}
    </Box>
  );
}
