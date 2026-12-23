// Who owns what at one table, and the messages the players of a table pass each other. No React, no three.js.
import { TILES, TILE_COUNT, type GroupId } from "@/features/games/town/engine/town-board";

/** Square to the server-clock time it was bought at. */
export type Plots = Readonly<Record<number, number>>;
/** A player of the table as the others know them. */
export type Seat = { id: string; plots: Plots; online: boolean };

export const RENT_RATE = 0.25;
export const GROUP_BONUS = 2;

const groupTiles = (group: GroupId) => TILES.flatMap((tile, index) => (tile.group === group ? [index] : []));

/** Rent of a square for an owner with these plots: a quarter of the price, doubled once the whole subject is theirs. */
export function rentOf(tile: number, ownerPlots: Plots): number {
  const { price, group } = TILES[tile];
  if (!price || !group) return 0;
  const whole = groupTiles(group).every((index) => index in ownerPlots);
  return Math.round(price * RENT_RATE) * (whole ? GROUP_BONUS : 1);
}

/** Two players may buy a square in the same second: the earlier claim holds, then the lower id. */
export function ownerOf(tile: number, seats: readonly Seat[]): Seat | null {
  let owner: Seat | null = null;
  for (const seat of seats) {
    if (!(tile in seat.plots)) continue;
    if (!owner || seat.plots[tile] < owner.plots[tile] || (seat.plots[tile] === owner.plots[tile] && seat.id < owner.id)) owner = seat;
  }
  return owner;
}

export type TownMessage =
  | { kind: "state"; pos: number; cash: number; plots: Plots }
  | { kind: "rent"; to: string; tile: number; amount: number };

const isTile = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value < TILE_COUNT;
const isMoney = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0 && value < 1e7;

/** A message of a mate, or null: it comes from another student's browser, so nothing in it is taken on trust. */
export function readTownMessage(raw: unknown): TownMessage | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { kind, pos, cash, plots, to, tile, amount } = raw as Record<string, unknown>;
  if (kind === "rent") return typeof to === "string" && isTile(tile) && isMoney(amount) ? { kind, to, tile, amount: Math.floor(amount) } : null;
  if (kind !== "state" || !isTile(pos) || !isMoney(cash) || typeof plots !== "object" || plots === null) return null;
  const known: Record<number, number> = {};
  for (const [key, at] of Object.entries(plots)) {
    const index = Number(key);
    if (isTile(index) && TILES[index].kind === "plot" && typeof at === "number" && Number.isFinite(at)) known[index] = at;
  }
  return { kind, pos, cash: Math.floor(cash), plots: known };
}

/** What a rent message really brings me: nothing unless the square is mine, and never more than it can charge. */
export function rentDue(message: Extract<TownMessage, { kind: "rent" }>, me: Seat): number {
  if (message.to !== me.id || !(message.tile in me.plots)) return 0;
  return Math.min(message.amount, rentOf(message.tile, me.plots));
}
