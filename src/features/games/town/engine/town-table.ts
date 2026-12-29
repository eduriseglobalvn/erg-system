// One table of Phố Tri Thức as the server sends it to this player. The server decides everything (dice, money, who owns
// what); this file only reads what it sent and does the few sums the screen needs.
import { HAND_CARDS, TILES, type HandCard } from "@/features/games/town/engine/town-board";

/** The whole table is in the same part of the round. */
export type Phase = "ROLL" | "ROLLED" | "WALK" | "QUESTION" | "RESULT" | "DEAL" | "AUCTION";
/** Why a player is asked a question: what a right answer gives. */
export type Purpose = "BUY" | "RENT" | "UPGRADE" | "FEE" | "DUEL" | "BONUS" | "JAIL";
export type BellKind = "GOLD" | "MARKET" | "ORAL";

export type Seat = {
  id: string; name: string; pos: number; cash: number; worth: number; debt: number; energy: number; shield: boolean; online: boolean; pet: string | null; petStage: number;
  detained: boolean; detainedRounds: number;
  /** Right answers in a row in detention, and wrong ones in a row outside of it. */
  freeStreak: number; wrongs: number;
  rolled: boolean;
  /** The throw stands: `steps` is how far the piece goes. */
  set: boolean; dice: readonly [number, number]; steps: number;
  flying: boolean; choosing: boolean; answered: boolean;
  /** Told only when the questions are closed. */
  right: boolean | null;
};
export type Plot = { owner: string; level: number; rent: number };
/** This player's own question. `with`: who is asked the same one on the same square. */
export type Ask = { purpose: Purpose; tile: number; startsAt: number; deadline: number; rival: string | null; with: string[]; answered: boolean; question: unknown };
/**
 * This player's choice after a right answer. BUILD: what to build on the square (`level` is how high it stands now, 0
 * when it is still free, `most` how high it may go, `step` the price of one level). TAKEOVER: buy a rival's square for `cost`.
 */
export type Deal = { kind: "BUILD" | "TAKEOVER"; tile: number; level: number; most: number; step: number; cost: number };
export type Auction = { tile: number; bid: number; bidder: string | null; deadline: number };
/** `from` gives the squares `give` and `cash` for the squares `want`; negative cash is asked for. */
export type Offer = { id: number; from: string; to: string; give: number[]; want: number[]; cash: number; until: number };
/** Something that happened, told once; `seq` grows by one per event of a table. */
export type TownEvent = { seq: number; type: string } & Record<string, unknown>;

export type TableView = {
  no: number;
  round: number;
  phase: Phase;
  /** The game clock when this was sent; deadlines are on the same clock, which stands still while the room is paused. */
  clock: number;
  deadline: number;
  /** The last minutes: every rent is doubled. */
  rush: boolean;
  seats: Seat[];
  plots: Record<number, Plot>;
  hand: HandCard[];
  /** What this player did already in this round. */
  played: boolean;
  offered: boolean;
  rerolled: boolean;
  /** What leaving detention costs this player. */
  bail: number;
  ask: Ask | null;
  deal: Deal | null;
  auction: Auction | null;
  offers: Offer[];
  bell: { kind: BellKind; until: number } | null;
  events: TownEvent[];
};

export const MAX_ENERGY = 3;
export const SHIELD_COST = 2;
export const MAX_LEVEL = 3;
export const MIN_RAISE = 10;
export const WRONGS_TO_DETENTION = 6;
export const FREE_STREAK = 3;
export const DETENTION_ROUNDS = 5;
export const OFFER_SQUARES = 5;
/** How long each part of a round lasts at most, for the ring around the seconds. */
export const PHASE_MS: Record<Phase, number> = { ROLL: 5000, ROLLED: 4000, WALK: 3000, QUESTION: 15_000, RESULT: 4000, DEAL: 5000, AUCTION: 8000 };

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const num = (value: unknown, otherwise = 0) => (typeof value === "number" && Number.isFinite(value) ? value : otherwise);
const str = (value: unknown) => (typeof value === "string" && value !== "" ? value : null);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const tiles = (value: unknown) => list(value).map(Number).filter((tile) => TILES[tile]);

function readSeat(seat: Record<string, unknown>): Seat {
  const dice = list(seat.dice);
  const thrown = [num(dice[0]), num(dice[1])] as const;
  return {
    id: String(seat.id), name: str(seat.name) ?? "Bạn cùng bàn", pos: num(seat.pos) % TILES.length, cash: num(seat.cash), worth: num(seat.worth), debt: num(seat.debt),
    energy: num(seat.energy), shield: seat.shield === true, online: seat.online !== false, pet: str(seat.pet), petStage: num(seat.petStage),
    detained: seat.detained === true, detainedRounds: num(seat.detainedRounds), freeStreak: num(seat.freeStreak), wrongs: num(seat.wrongs),
    rolled: seat.rolled === true, set: seat.set === true, dice: thrown, steps: Math.max(1, thrown[0] + thrown[1] + num(seat.nudge)),
    flying: seat.flying === true, choosing: seat.choosing === true, answered: seat.answered === true, right: typeof seat.right === "boolean" ? seat.right : null,
  };
}

/** The table out of a server message, or null when it is not one (an older server, a broken frame). */
export function readTable(raw: unknown): TableView | null {
  if (!isObject(raw) || !Array.isArray(raw.seats) || typeof raw.phase !== "string" || typeof raw.round !== "number") return null;
  const plots: Record<number, Plot> = {};
  for (const [tile, plot] of Object.entries(isObject(raw.plots) ? raw.plots : {})) {
    if (isObject(plot) && TILES[Number(tile)]) plots[Number(tile)] = { owner: String(plot.owner), level: num(plot.level, 1), rent: num(plot.rent) };
  }
  const ask = isObject(raw.ask) ? raw.ask : null;
  const auction = isObject(raw.auction) && TILES[num(raw.auction.tile, -1)] ? raw.auction : null;
  const bell = isObject(raw.bell) ? raw.bell : null;
  const deal = isObject(raw.deal) && TILES[num(raw.deal.tile, -1)] ? raw.deal : null;
  return {
    no: num(raw.no), round: raw.round, phase: raw.phase as Phase, clock: num(raw.clock), deadline: num(raw.deadline), rush: raw.rush === true,
    seats: raw.seats.filter(isObject).map(readSeat), plots,
    hand: list(raw.hand).filter((card): card is HandCard => HAND_CARDS.includes(card as HandCard)),
    played: raw.played === true, offered: raw.offered === true, rerolled: raw.rerolled === true, bail: num(raw.bail),
    ask: ask && {
      purpose: (str(ask.purpose) ?? "BONUS") as Purpose, tile: num(ask.tile), startsAt: num(ask.startsAt), deadline: num(ask.deadline), rival: str(ask.rival),
      with: list(ask.with).map(String), answered: ask.answered === true, question: ask.question ?? null,
    },
    deal: deal && { kind: deal.kind === "TAKEOVER" ? "TAKEOVER" : "BUILD", tile: num(deal.tile), level: num(deal.level), most: num(deal.most, 1), step: num(deal.step), cost: num(deal.cost) },
    auction: auction && { tile: num(auction.tile), bid: num(auction.bid), bidder: str(auction.bidder), deadline: num(auction.deadline) },
    offers: list(raw.offers).filter(isObject).map((offer) => ({ id: num(offer.id), from: String(offer.from), to: String(offer.to), give: tiles(offer.give), want: tiles(offer.want), cash: num(offer.cash), until: num(offer.until) })),
    bell: bell && str(bell.kind) ? { kind: bell.kind as BellKind, until: num(bell.until) } : null,
    events: list(raw.events).filter((event): event is TownEvent => isObject(event) && typeof event.seq === "number" && typeof event.type === "string"),
  };
}

/** The game clock now, from a table received `at` (this computer's clock); it stands still while the room does. */
export const tableClock = (table: Pick<TableView, "clock">, at: number, nowMs: number, running: boolean) => table.clock + (running ? Math.max(0, nowMs - at) : 0);

/** What building the square of a BUILD choice up to `level` costs: the square itself when it is free, then each level above the first. */
export const buildCost = (deal: Pick<Deal, "tile" | "level" | "step">, level: number) =>
  (deal.level === 0 ? (TILES[deal.tile].price ?? 0) : 0) + (level - Math.max(1, deal.level)) * deal.step;

/** What a visitor pays on a plot built to `level`, before any doubling: the server's TownTable.rent. */
export const rentAt = (tile: number, level: number) => Math.floor((Math.floor((TILES[tile].price ?? 0) / 5) * [2, 5, 10][level - 1]) / 2);

/** What the top level of an owned square brings when it is sold; the square itself once only a stall stands there. */
export const saleOf = (tile: number, level: number) => Math.floor((TILES[tile].price ?? 0) / (level > 1 ? 4 : 2));

/** The least a player may bid now. */
export const leastBid = ({ bid, bidder }: Pick<Auction, "bid" | "bidder">) => (bidder === null ? bid : bid + MIN_RAISE);

/** The squares a player owns, in the order of the board. */
export const squaresOf = (table: Pick<TableView, "plots">, id: string) => Object.entries(table.plots).filter(([, { owner }]) => owner === id).map(([tile]) => Number(tile));

/** Who stands on the same square after this throw, the meeting with `meId` first; null when nobody met. */
export function meetingOf({ seats, plots }: Pick<TableView, "seats" | "plots">, meId: string): { tile: number; ids: string[]; race: boolean } | null {
  const landed = seats.filter(({ detained, flying }) => !detained && !flying);
  const met = landed.filter((seat) => landed.some((other) => other !== seat && other.pos === seat.pos));
  const tile = (met.find(({ id }) => id === meId) ?? met[0])?.pos;
  if (tile === undefined) return null;
  const { kind } = TILES[tile];
  return { tile, ids: met.filter(({ pos }) => pos === tile).map(({ id }) => id).sort((a, b) => Number(b === meId) - Number(a === meId)), race: (kind === "plot" || kind === "bus") && !plots[tile] };
}

/** What happened since the last throw: the story of this round. */
export const roundEvents = ({ events }: Pick<TableView, "events">) => events.slice(events.findLastIndex(({ type }) => type === "rolled") + 1);
