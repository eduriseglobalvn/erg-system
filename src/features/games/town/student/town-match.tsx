// One student's game in a room: the board, the dice, the questions in the homework player, and the mates of the table.
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import { useCallback, useEffect, useEffectEvent, useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";

import { myTeam } from "@/features/games/climb/student/climb-run";
import { useRounds } from "@/features/games/climb/student/use-rounds";
import type { ClientMessage, PlayerState } from "@/features/games/game-types";
import { formatClock } from "@/features/games/hack/ui/hack-ui";
import { remainingMs, type RoomViewState } from "@/features/games/room-state";
import { startTown } from "@/features/games/town/engine/start-town";
import { TILES } from "@/features/games/town/engine/town-board";
import { decide, finishRound, netWorth, rollDice, settle, takeTurn, type Pending, type Table, type TownState } from "@/features/games/town/engine/town-rules";
import type { StageView, TownStage } from "@/features/games/town/engine/town-stage";
import { ownerOf, readTownMessage, rentDue, type Plots } from "@/features/games/town/engine/town-table";
import { TownHud, stageSx, type HudSeat } from "@/features/games/town/student/town-hud";
import { firstTown, saveKey } from "@/features/games/town/student/town-save";
import { describeEvent, TOWN_ROUND_COPY } from "@/features/games/town/ui/town-copy";
import { QuestionCard } from "@/features/games/ui/question-card";
import { useNow } from "@/features/games/use-now";

const REPORT_MS = 500;
/** The server may have cut a report short (it limits how fast money grows): say it again every few seconds. */
const REPORT_AGAIN = 10;
/** Mates who came late or reloaded learn where everybody stands. */
const HEARTBEAT_MS = 4000;
/** The clock turns yellow for the last seconds. */
const HURRY_MS = 30_000;

/** Takes what a player of the same table sent. */
export type TownMailbox = { receive: (from: string, message: unknown) => void };
type MateState = { pos: number; cash: number; plots: Plots };
type Member = { playerId: string; displayName: string; online: boolean };

function Clock({ state }: { state: RoomViewState }) {
  const left = remainingMs(state, useNow(250));
  return <Typography role="timer" aria-label="Thời gian còn lại" variant="h4" component="p" sx={{ fontVariantNumeric: "tabular-nums", color: left < HURRY_MS ? "warning.light" : undefined }}>{formatClock(left)}</Typography>;
}

const tableOf = (meId: string, members: readonly Member[], mates: Readonly<Record<string, MateState>>): Table => ({
  meId,
  mates: members.filter(({ playerId }) => playerId !== meId).map(({ playerId, online }) => ({ id: playerId, plots: mates[playerId]?.plots ?? {}, online })),
});

function store(key: string, town: TownState) {
  try {
    window.localStorage.setItem(key, JSON.stringify(town));
  } catch {
    // A browser that keeps nothing: the game goes on, only a reload starts from the money the server knows.
  }
}

function stored(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

type TownMatchProps = { ref: Ref<TownMailbox>; roomId: string; state: RoomViewState; me: PlayerState; send: (message: ClientMessage) => boolean };

export function TownMatch({ ref, roomId, state, me, send }: TownMatchProps) {
  const meId = me.playerId;
  const key = saveKey(roomId, meId);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stage, setStage] = useState<TownStage | null>(null);
  const [town, setTown] = useState(() => firstTown(stored(key), me, state.round));
  const [mates, setMates] = useState<Readonly<Record<string, MateState>>>({});
  /** Where my piece stands on the screen: it follows the dice, a moment behind the rules. */
  const [shownPos, setShownPos] = useState(town.pos);
  /** Money as it was before a roll, shown until the piece has arrived. */
  const [before, setBefore] = useState<TownState | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const rounds = useRounds(state, send);
  const held = state.phase !== "RUNNING" || state.connection !== "open";

  const team = myTeam(state.teams, meId);
  const members = useMemo<Member[]>(
    () => [...(team?.members ?? [{ playerId: meId, displayName: me.displayName, online: true }])].sort((a, b) => a.playerId.localeCompare(b.playerId)),
    [team, meId, me.displayName],
  );
  const table = useMemo(() => tableOf(meId, members, mates), [meId, members, mates]);

  const view = useMemo<StageView>(() => {
    const seats = [{ id: meId, plots: town.plots, online: true }, ...table.mates];
    const owners: Record<number, number> = {};
    TILES.forEach((tile, index) => {
      const owner = tile.kind === "plot" ? ownerOf(index, seats) : null;
      if (owner) owners[index] = members.findIndex(({ playerId }) => playerId === owner.id);
    });
    const tokens = members.map(({ playerId, online }, seat) => ({ id: playerId, seat, pos: playerId === meId ? shownPos : (mates[playerId]?.pos ?? 0), me: playerId === meId, away: playerId !== meId && !online }));
    return { tokens, owners };
  }, [meId, members, mates, table, town.plots, shownPos]);

  // What handlers outside React's render need: a mate's message and the end of an animation arrive at any time.
  const latest = useRef({ town, mates, members, table, view });
  useEffect(() => {
    Object.assign(latest.current, { mates, members, table, view });
  });
  const commit = useCallback((next: TownState) => {
    latest.current.town = next;
    setTown(next);
    store(key, next);
  }, [key]);
  const nameOf = (id: string) => latest.current.members.find(({ playerId }) => playerId === id)?.displayName ?? "bạn cùng bàn";

  useEffect(() => {
    const parent = stageRef.current;
    if (!parent) return undefined;
    let live = true;
    let started: TownStage | null = null;
    void startTown(parent).then((next) => {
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
  useEffect(() => stage?.setView(view), [stage, view]);

  useImperativeHandle(ref, () => ({
    receive: (from, raw) => {
      const message = from === meId ? null : readTownMessage(raw);
      if (!message) return;
      const current = latest.current;
      if (message.kind === "rent") {
        const amount = rentDue(message, { id: meId, plots: current.town.plots, online: true });
        if (amount <= 0) return;
        commit({ ...current.town, cash: current.town.cash + amount });
        setNote(`${nameOf(from)} trả bạn ${amount} xu tiền thuê ${TILES[message.tile].name}`);
        return;
      }
      const known = { ...current.mates, [from]: { pos: message.pos, cash: message.cash, plots: message.plots } };
      current.mates = known;
      setMates(known);
      const { state: kept, lost } = settle(current.town, tableOf(meId, current.members, known));
      if (lost.length === 0) return;
      commit(kept);
      setNote(`${lost.map((tile) => TILES[tile].name).join(", ")}: bạn cùng bàn mua trước, bạn được hoàn tiền`);
    },
  }), [meId, commit]);

  // Tells the table where I stand: at once after every change, and again from time to time.
  const shared = JSON.stringify({ kind: "state", pos: town.pos, cash: town.cash, plots: town.plots });
  const inTeam = team !== undefined;
  useEffect(() => {
    if (!inTeam || held) return undefined;
    const tell = () => void send({ type: "team", data: JSON.parse(shared) as unknown });
    tell();
    const timer = window.setInterval(tell, HEARTBEAT_MS);
    return () => window.clearInterval(timer);
  }, [shared, inTeam, held, send]);

  // The teacher's screen and the ranking: everything I own, counted in money.
  useEffect(() => {
    if (held) return undefined;
    let sent = "";
    let ticks = 0;
    const timer = window.setInterval(() => {
      const current = latest.current.town;
      const data = { value: netWorth(current), stage: Math.min(999, current.laps), lives: Math.min(9, Object.keys(current.plots).length), activity: "playing" };
      const now = JSON.stringify(data);
      ticks += 1;
      if ((now !== sent || ticks % REPORT_AGAIN === 0) && send({ type: "progress", data })) sent = now;
    }, REPORT_MS);
    return () => window.clearInterval(timer);
  }, [held, send]);

  const busy = before !== null;
  const head = town.queue[0];
  const canRoll = stage !== null && !busy && !held && head === undefined;

  const roll = async () => {
    if (!stage || !canRoll) return;
    const current = latest.current.town;
    const dice = rollDice(Math.random);
    // Decided and saved before anything moves: reloading the page cannot roll again.
    const { state: next, events } = takeTurn(current, dice, latest.current.table, Math.random);
    commit(next);
    for (const event of events) if (event.type === "rent" && event.amount > 0) send({ type: "team", data: { kind: "rent", to: event.to, tile: event.tile, amount: event.amount } });
    setBefore(current);
    setNote(null);
    await stage.roll(dice);
    const shown = latest.current.view;
    stage.setView({ ...shown, tokens: shown.tokens.map((token) => (token.me ? { ...token, pos: next.pos } : token)) });
    setShownPos(next.pos);
    await stage.settled();
    setBefore(null);
    setNote(events.map((event) => describeEvent(event, nameOf)).join(" · ") || null);
  };

  const rollKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.code !== "Space" || event.repeat || !canRoll) return;
    event.preventDefault();
    void roll();
  });
  useEffect(() => {
    window.addEventListener("keydown", rollKey);
    return () => window.removeEventListener("keydown", rollKey);
  }, []);

  // The round at the head of the queue is asked once the piece stands still, and paid out when its last answer is in.
  const asked = useRef<Pending | null>(null);
  const ask = useEffectEvent((pending: Extract<Pending, { kind: "round" }>) => {
    if (asked.current === pending) return;
    asked.current = pending;
    // The hook is typed for the climb's rounds; to the server a kind is only a name from the game's definition.
    rounds.open(pending.round as Parameters<typeof rounds.open>[0]);
  });
  useEffect(() => {
    if (!busy && head?.kind === "round") ask(head);
  }, [busy, head]);

  const paidNo = rounds.paid?.no;
  const lastPaid = useRef(0);
  const payOut = useEffectEvent(() => {
    const current = latest.current.town;
    const first = current.queue[0];
    if (!rounds.paid || rounds.paid.no === lastPaid.current || first?.kind !== "round" || asked.current !== first) return;
    lastPaid.current = rounds.paid.no;
    const { state: next, events } = finishRound(current, rounds.paid.right, latest.current.table, Date.now() + state.clockOffsetMs);
    commit(next);
    setNote(events.map((event) => describeEvent(event, nameOf)).join(" · ") || null);
  });
  useEffect(() => payOut(), [paidNo]);

  const shownTown = before ?? town;
  const seats: HudSeat[] = members.map(({ playerId, displayName, online }, seat) => {
    const mine = playerId === meId;
    return { id: playerId, name: displayName, seat, online: mine || online, me: mine, worth: mine ? netWorth(shownTown) : netWorth(mates[playerId] ?? { cash: 0, plots: {} }) };
  });
  const rollLabel = stage === null ? "Đang dựng bàn cờ…" : busy ? "Đang đi…" : head ? "Chờ trả lời" : "Đổ xúc xắc";

  return (
    <Box sx={stageSx}>
      <Box ref={stageRef} sx={{ position: "absolute", inset: 0 }} />
      <TownHud
        cash={shownTown.cash}
        worth={netWorth(shownTown)}
        plots={Object.keys(shownTown.plots).length}
        seats={seats}
        table={team?.no ?? null}
        note={rounds.card ? null : rounds.waiting ? "Đang lấy câu hỏi…" : note}
        offer={!busy && head?.kind === "offer" ? head.tile : null}
        canRoll={canRoll}
        rollLabel={rollLabel}
        flat={stage?.kind === "2d"}
        onRoll={() => void roll()}
        onOffer={(buy) => commit(decide(latest.current.town, buy))}
        corner={
          <>
            <Clock state={state} />
            {state.leaderboard?.me && <Typography variant="caption" component="p">Hạng {state.leaderboard.me.rank} của lớp</Typography>}
          </>
        }
      />
      {rounds.card && <QuestionCard {...rounds.card} kind={rounds.card.kind as keyof typeof TOWN_ROUND_COPY} copy={TOWN_ROUND_COPY} key={rounds.card.key} onSubmit={rounds.answer} onNext={rounds.next} />}
    </Box>
  );
}
