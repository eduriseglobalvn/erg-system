// The board of one table: starts it, tells it what the table looks like, and shows and plays what just happened.
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";

import { startTown } from "@/features/games/town/engine/start-town";
import { playSound, type TownSound } from "@/features/games/town/engine/town-sound";
import { EMPTY_VIEW, type Mood, type StageView, type TownStage } from "@/features/games/town/engine/town-stage";
import type { Phase, Seat, TableView, TownEvent } from "@/features/games/town/engine/town-table";
import type { Insets } from "@/features/games/town/engine/town-view";
import { petOf } from "@/features/games/town/student/town-parts";

/** A throw that never ends (a lost graphics context) must not hold the pieces back. */
const ROLL_WAIT_MS = 1200;

function moodOf(phase: Phase, { answered, right, detained }: Seat): Mood {
  if (right !== null) return right ? "cheer" : "sad";
  if (phase === "QUESTION") return answered ? "idle" : "think";
  return detained ? "sad" : "idle";
}

/** What the board shows of a table. */
export function stageView(table: TableView, meId: string): StageView {
  const seatOf = (id: string) => Math.max(0, table.seats.findIndex((seat) => seat.id === id));
  return {
    tokens: table.seats.map((each, seat) => {
      const { id, pos, online, detained, petStage } = each;
      const walked = table.phase === "WALK" ? table.events.findLast((event) => event.type === "moved" && event.by === id) : undefined;
      const via = walked && Number(walked.to) !== pos ? Number(walked.to) : null;
      return { id, seat, pos, via, me: id === meId, away: !online, detained, mood: moodOf(table.phase, each), pet: { species: petOf(each, seat), stage: Math.min(6, Math.max(1, petStage)) } };
    }),
    plots: Object.fromEntries(Object.entries(table.plots).map(([tile, { owner, level, rent }]) => [tile, { seat: seatOf(owner), level, rent }])),
  };
}

const text = (value: unknown) => (typeof value === "string" && value !== "" ? value : null);

/** Who pays whom in an event, null being the bank; nothing when no money moved. */
export function payment(event: TownEvent): { from: string | null; to: string | null } | null {
  const by = text(event.by);
  if (event.type === "rent") return { from: by, to: text(event.to) };
  if (event.type === "taken") return { from: by, to: text(event.from) };
  if (event.type === "fee" || event.type === "bail" || event.type === "auctioned") return { from: by, to: null };
  if (event.type === "salary" || event.type === "bonus" || event.type === "ownerBonus") return { from: null, to: by };
  if (event.type === "duel" && event.winner && Array.isArray(event.ids)) return { from: event.ids.map(String).find((id) => id !== event.winner) ?? null, to: String(event.winner) };
  return null;
}

function soundOf(event: TownEvent, meId: string): TownSound | null {
  if (event.type === "bell" || event.type === "rush" || event.type === "group") return "bell";
  if (event.type === "detained" && event.by === meId) return "jail";
  if ((event.type === "bought" || event.type === "upgraded") && event.by === meId) return "build";
  return payment(event)?.to === meId ? "coin" : null;
}

export function useTownStage(parent: RefObject<HTMLDivElement | null>, table: TableView | null, meId: string, insets: Insets): TownStage | null {
  const [stage, setStage] = useState<TownStage | null>(null);
  const view = useMemo(() => (table ? stageView(table, meId) : EMPTY_VIEW), [table, meId]);

  useEffect(() => {
    if (!parent.current) return undefined;
    let live = true;
    let started: TownStage | null = null;
    void startTown(parent.current).then((next) => {
      if (!live) return next.destroy();
      started = next;
      return setStage(next);
    });
    return () => {
      live = false;
      started?.destroy();
      setStage(null);
    };
  }, [parent]);

  useEffect(() => stage?.setInsets(insets), [stage, insets]);

  // The player's throw rolls the dice first; the pieces walk when they lie still. What happened before this page opened is not shown again.
  const seen = useRef<number | null>(null);
  const rolling = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => {
    if (!stage || !table) return undefined;
    const last = seen.current;
    seen.current = table.events.at(-1)?.seq ?? last ?? 0;
    const fresh = last === null ? [] : table.events.filter(({ seq }) => seq > last);
    const thrown = fresh.findLast((event) => event.type === "rolled" && event.by === meId);
    if (thrown && Array.isArray(thrown.dice)) {
      playSound("dice");
      rolling.current = Promise.race([stage.roll([Number(thrown.dice[0]), Number(thrown.dice[1])]), new Promise((done) => setTimeout(done, ROLL_WAIT_MS))]);
    }
    for (const event of fresh) {
      const paid = payment(event);
      if (paid) stage.pay(paid.from, paid.to);
    }
    for (const sound of new Set(fresh.map((event) => soundOf(event, meId)))) if (sound) playSound(sound);
    let live = true;
    void rolling.current.then(() => live && stage.setView(view));
    return () => {
      live = false;
    };
  }, [stage, table, view, meId]);

  return stage;
}
