// Where a student's game stands, kept in the browser: the server only remembers the money and the open round.
import { TILE_COUNT } from "@/features/games/town/engine/town-board";
import { firstState, RULES, type Pending, type RoundKind, type TownState } from "@/features/games/town/engine/town-rules";
import type { PlayerState, RoundData } from "@/features/games/game-types";

const ROUNDS: readonly string[] = ["BUY", "QUIZ", "RESCUE"] satisfies RoundKind[];

export const saveKey = (roomId: string, playerId: string) => `erg-town:${roomId}:${playerId}`;

const isTile = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value < TILE_COUNT;

function readPending(raw: unknown): Pending | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { kind, tile, round } = raw as Record<string, unknown>;
  if (kind === "offer") return isTile(tile) ? { kind, tile } : null;
  if (kind !== "round" || typeof round !== "string" || !ROUNDS.includes(round)) return null;
  return { kind, round: round as RoundKind, ...(isTile(tile) && { tile }) };
}

function readSaved(saved: string | null): TownState | null {
  try {
    const { pos, cash, plots, queue, laps } = JSON.parse(saved ?? "null") as Record<string, unknown>;
    if (!isTile(pos) || typeof cash !== "number" || !Number.isFinite(cash) || cash < 0 || typeof plots !== "object" || plots === null || !Array.isArray(queue)) return null;
    const owned = Object.fromEntries(Object.entries(plots).filter(([tile, at]) => isTile(Number(tile)) && typeof at === "number"));
    return { pos, cash, plots: owned as TownState["plots"], queue: queue.flatMap((item) => readPending(item) ?? []), laps: typeof laps === "number" ? laps : 0 };
  } catch {
    return null;
  }
}

/**
 * The game to go on with after the page loaded: what this browser saved, or on another computer the money the server
 * knows, as cash at the gate. A round the server still has open is asked first either way.
 */
export function firstTown(saved: string | null, me: Pick<PlayerState, "value">, round: RoundData | null): TownState {
  const town = readSaved(saved) ?? firstState(me.value && me.value > 0 ? me.value : RULES.startCash);
  const head = town.queue[0];
  if (!round?.open || !ROUNDS.includes(round.kind) || (head?.kind === "round" && head.round === round.kind)) return town;
  return { ...town, queue: [{ kind: "round", round: round.kind as RoundKind }, ...town.queue.filter(({ kind }) => kind !== "offer")] };
}
