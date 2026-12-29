// One table of Phố Tri Thức as the server keeps it. The server decides everything (turns, dice, who owns what);
// this file only reads what it sent and does the few sums the screen needs.
import { TILES } from "@/features/games/town/engine/town-board";

export type Phase = "ROLL" | "ROLLED" | "FLY" | "QUESTION" | "RESULT" | "DEAL" | "AUCTION";
/** Why the table is asked a question: what the answer of the player whose turn it is decides. */
export type Purpose = "BUY" | "RENT" | "UPGRADE" | "FEE" | "DUEL" | "BONUS";
export type BellKind = "GOLD" | "MARKET" | "ORAL";

export type Seat = { id: string; name: string; pos: number; cash: number; worth: number; energy: number; shield: boolean; detained: boolean; pet: string | null; petStage: number; online: boolean };
export type Plot = { owner: string; level: number; rent: number };
export type Ask = { purpose: Purpose; tile: number; startsAt: number; deadline: number; rival: string | null; answered: string[]; question: unknown; marks: Record<string, boolean> | null };
/**
 * The choice of the player whose turn it is, after a right answer. BUILD: what to build on the square (`level` is how
 * high it stands now, 0 when it is still free; `step` is the price of one level). TAKEOVER: buy a rival's square for `cost`.
 */
export type Deal = { kind: "BUILD" | "TAKEOVER"; tile: number; level: number; step: number; cost: number };
export type Auction = { tile: number; bid: number; bidder: string | null; deadline: number };
/** Something that happened, told once; `seq` grows by one per event of a table. */
export type TownEvent = { seq: number; type: string } & Record<string, unknown>;

export type TableView = {
  no: number;
  turnNo: number;
  /** Whose turn it is. */
  active: string;
  phase: Phase;
  /** The game clock when this was sent; deadlines are on the same clock, which stands still while the room is paused. */
  clock: number;
  deadline: number;
  dice: readonly [number, number];
  rerolled: boolean;
  seats: Seat[];
  plots: Record<number, Plot>;
  ask: Ask | null;
  auction: Auction | null;
  deal: Deal | null;
  bell: { kind: BellKind; until: number } | null;
  events: TownEvent[];
};

export const MAX_ENERGY = 3;
export const SHIELD_COST = 2;
export const MAX_LEVEL = 3;
export const MIN_RAISE = 10;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const num = (value: unknown, otherwise = 0) => (typeof value === "number" && Number.isFinite(value) ? value : otherwise);
const str = (value: unknown) => (typeof value === "string" && value !== "" ? value : null);

/** The table out of a server message, or null when it is not one (an older server, a broken frame). */
export function readTable(raw: unknown): TableView | null {
  if (!isObject(raw) || !Array.isArray(raw.seats) || typeof raw.phase !== "string" || typeof raw.active !== "string") return null;
  const seats = raw.seats.filter(isObject).map((seat): Seat => ({
    id: String(seat.id), name: str(seat.name) ?? "Bạn cùng bàn", pos: num(seat.pos) % TILES.length, cash: num(seat.cash), worth: num(seat.worth),
    energy: num(seat.energy), shield: seat.shield === true, detained: seat.detained === true, pet: str(seat.pet), petStage: num(seat.petStage), online: seat.online !== false,
  }));
  const plots: Record<number, Plot> = {};
  for (const [tile, plot] of Object.entries(isObject(raw.plots) ? raw.plots : {})) {
    if (isObject(plot) && TILES[Number(tile)]) plots[Number(tile)] = { owner: String(plot.owner), level: num(plot.level, 1), rent: num(plot.rent) };
  }
  const ask = isObject(raw.ask) ? raw.ask : null;
  const auction = isObject(raw.auction) ? raw.auction : null;
  const bell = isObject(raw.bell) ? raw.bell : null;
  const deal = isObject(raw.deal) && TILES[num(raw.deal.tile, -1)] ? raw.deal : null;
  const dice = Array.isArray(raw.dice) ? raw.dice : [];
  return {
    no: num(raw.no), turnNo: num(raw.turnNo), active: raw.active, phase: raw.phase as Phase, clock: num(raw.clock), deadline: num(raw.deadline),
    dice: [num(dice[0], 1), num(dice[1], 1)], rerolled: raw.rerolled === true, seats, plots,
    ask: ask && {
      purpose: (str(ask.purpose) ?? "BONUS") as Purpose, tile: num(ask.tile), startsAt: num(ask.startsAt), deadline: num(ask.deadline), rival: str(ask.rival),
      answered: Array.isArray(ask.answered) ? ask.answered.map(String) : [], question: ask.question ?? null,
      marks: isObject(ask.marks) ? Object.fromEntries(Object.entries(ask.marks).map(([id, right]) => [id, right === true])) : null,
    },
    auction: auction && { tile: num(auction.tile), bid: num(auction.bid), bidder: str(auction.bidder), deadline: num(auction.deadline) },
    deal: deal && { kind: deal.kind === "TAKEOVER" ? "TAKEOVER" : "BUILD", tile: num(deal.tile), level: num(deal.level), step: num(deal.step), cost: num(deal.cost) },
    bell: bell && str(bell.kind) ? { kind: bell.kind as BellKind, until: num(bell.until) } : null,
    events: Array.isArray(raw.events) ? raw.events.filter((event): event is TownEvent => isObject(event) && typeof event.seq === "number" && typeof event.type === "string") : [],
  };
}

/** The game clock now, from a table received `at` (this computer's clock); it stands still while the room does. */
export const tableClock = (table: Pick<TableView, "clock">, at: number, nowMs: number, running: boolean) => table.clock + (running ? Math.max(0, nowMs - at) : 0);

/** What building the square of a BUILD choice up to `level` costs: the square itself when it is free, then each level above the first. */
export const buildCost = (deal: Pick<Deal, "tile" | "level" | "step">, level: number) =>
  (deal.level === 0 ? (TILES[deal.tile].price ?? 0) : 0) + (level - Math.max(1, deal.level)) * deal.step;

/** What a visitor pays on a plot built to `level`, before the doubling of a whole subject: the server's TownTable.rent. */
export const rentAt = (tile: number, level: number) => Math.floor((Math.floor((TILES[tile].price ?? 0) / 5) * [2, 5, 10][level - 1]) / 2);

/** The least a player may bid now. */
export const leastBid = ({ bid, bidder }: Pick<Auction, "bid" | "bidder">) => (bidder === null ? bid : bid + MIN_RAISE);
