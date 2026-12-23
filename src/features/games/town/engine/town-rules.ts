// The rules of one player's turn in Phố Tri Thức: dice, the way round, buying, rent, fees, cards and going broke.
// Pure functions: the same input gives the same output, so they are tested without a browser.
import { CARDS, TILES, TILE_COUNT, type Card } from "@/features/games/town/engine/town-board";
import { ownerOf, rentOf, type Plots, type Seat } from "@/features/games/town/engine/town-table";

export const RULES = {
  startCash: 600,
  /** Per right answer of the three questions at the gate, the library and the hall. */
  quizPay: 60,
  /** Per right answer after going broke; `rescueFloor` when none was right, so the game goes on. */
  rescuePay: 100,
  rescueFloor: 50,
  /** A plot sold to pay a debt brings back this share of its price. */
  sellRate: 0.5,
} as const;

/** The rounds of questions; the names are the ones in the backend's games/TOWN.json. */
export type RoundKind = "BUY" | "QUIZ" | "RESCUE";
/** What the player has to do before the next roll. */
export type Pending = { kind: "offer"; tile: number } | { kind: "round"; round: RoundKind; tile?: number };

export type TownState = { pos: number; cash: number; plots: Plots; queue: readonly Pending[]; laps: number };

export type TownEvent =
  | { type: "rent"; to: string; tile: number; amount: number }
  | { type: "income" | "fee"; tile: number; amount: number }
  | { type: "away" | "poor" | "bought" | "taken" | "missed"; tile: number }
  | { type: "card"; card: Card }
  | { type: "bus" }
  | { type: "sold"; tiles: number[] }
  | { type: "broke" }
  | { type: "paid"; round: RoundKind; amount: number };

export type Table = { meId: string; mates: readonly Seat[] };
type Rng = () => number;

export const firstState = (cash: number = RULES.startCash): TownState => ({ pos: 0, cash, plots: {}, queue: [], laps: 0 });

export const netWorth = ({ cash, plots }: Pick<TownState, "cash" | "plots">) => cash + Object.keys(plots).reduce((sum, tile) => sum + (TILES[Number(tile)].price ?? 0), 0);

export function rollDice(rng: Rng): [number, number] {
  const die = () => 1 + Math.floor(rng() * 6);
  return [die(), die()];
}

/** Steps along the way; negative steps go back. Reaching or passing the gate forwards counts as a lap. */
export function advance(pos: number, steps: number): { pos: number; laps: number } {
  const raw = pos + steps;
  return { pos: ((raw % TILE_COUNT) + TILE_COUNT) % TILE_COUNT, laps: steps > 0 ? Math.floor(raw / TILE_COUNT) : 0 };
}

const seats = (state: TownState, { meId, mates }: Table): Seat[] => [{ id: meId, plots: state.plots, online: true }, ...mates];

/**
 * Takes money from the player. What the cash does not cover is raised by selling plots, cheapest first; when that is
 * not enough either the player is broke: no cash, no plots, and a round of rescue questions before anything else.
 */
export function pay(state: TownState, amount: number): { state: TownState; paid: number; sold: number[]; broke: boolean } {
  let cash = state.cash - amount;
  const plots = { ...state.plots };
  const sold: number[] = [];
  const cheapest = Object.keys(plots).map(Number).sort((a, b) => (TILES[a].price ?? 0) - (TILES[b].price ?? 0));
  for (const tile of cheapest) {
    if (cash >= 0) break;
    cash += Math.round((TILES[tile].price ?? 0) * RULES.sellRate);
    delete plots[tile];
    sold.push(tile);
  }
  if (cash >= 0) return { state: { ...state, cash, plots }, paid: amount, sold, broke: false };
  return { state: { ...state, cash: 0, plots: {}, queue: [{ kind: "round", round: "RESCUE" }] }, paid: amount + cash, sold, broke: true };
}

/** One roll: move, then whatever the square does. `events` say what happened, in order, for the screen and the mates. */
export function takeTurn(state: TownState, dice: readonly [number, number], table: Table, rng: Rng): { state: TownState; events: TownEvent[] } {
  const events: TownEvent[] = [];
  let gate = false;
  let broke = false;
  let next = state;

  const move = (steps: number) => {
    const moved = advance(next.pos, steps);
    gate ||= moved.laps > 0;
    next = { ...next, pos: moved.pos, laps: next.laps + moved.laps };
  };
  const toGate = () => {
    gate = true;
    next = { ...next, pos: 0, laps: next.laps + 1 };
  };
  const charge = (amount: number) => {
    const result = pay(next, amount);
    next = result.state;
    broke = result.broke;
    return result;
  };
  const after = (result: ReturnType<typeof pay>) => {
    if (result.sold.length) events.push({ type: "sold", tiles: result.sold });
    if (result.broke) events.push({ type: "broke" });
  };
  const queue = (pending: Pending) => {
    next = { ...next, queue: [...next.queue, pending] };
  };

  const land = (cards: boolean) => {
    const tile = next.pos;
    const { kind, price = 0, fee = 0 } = TILES[tile];
    if (kind === "plot") {
      const owner = ownerOf(tile, seats(next, table));
      if (!owner) {
        if (next.cash >= price) queue({ kind: "offer", tile });
        else events.push({ type: "poor", tile });
      } else if (owner.id === table.meId) {
        const amount = rentOf(tile, {});
        next = { ...next, cash: next.cash + amount };
        events.push({ type: "income", tile, amount });
      } else if (!owner.online) {
        events.push({ type: "away", tile });
      } else {
        const result = charge(rentOf(tile, owner.plots));
        events.push({ type: "rent", to: owner.id, tile, amount: result.paid });
        after(result);
      }
    } else if (kind === "quiz") {
      queue({ kind: "round", round: "QUIZ" });
    } else if (kind === "fee") {
      const result = charge(fee);
      events.push({ type: "fee", tile, amount: result.paid });
      after(result);
    } else if (kind === "bus") {
      events.push({ type: "bus" });
      toGate();
    } else if (kind === "card" && cards) {
      const card = CARDS[Math.min(CARDS.length - 1, Math.floor(rng() * CARDS.length))];
      events.push({ type: "card", card });
      if (card.cash && card.cash > 0) next = { ...next, cash: next.cash + card.cash };
      if (card.cash && card.cash < 0) after(charge(-card.cash));
      if (card.toGate) toGate();
      if (card.steps) {
        move(card.steps);
        // One card a turn: a second mystery box on the way is only a place to stand.
        land(false);
      }
    }
  };

  move(dice[0] + dice[1]);
  land(true);
  // Reaching the gate means class starts: three questions, unless the square already asked them.
  if (gate && !broke && !next.queue.some((pending) => pending.kind === "round" && pending.round === "QUIZ")) queue({ kind: "round", round: "QUIZ" });
  return { state: next, events };
}

/** The player answers the offer of a free plot: buying means one question first. */
export function decide(state: TownState, buy: boolean): TownState {
  const [head, ...rest] = state.queue;
  if (head?.kind !== "offer") return state;
  return { ...state, queue: buy ? [{ kind: "round", round: "BUY", tile: head.tile }, ...rest] : rest };
}

/** Pays out the round at the head of the queue. `now` is the server clock: it settles who was first on a plot. */
export function finishRound(state: TownState, right: number, table: Table, now: number): { state: TownState; events: TownEvent[] } {
  const [head, ...queue] = state.queue;
  if (head?.kind !== "round") return { state, events: [] };
  const next = { ...state, queue };
  if (head.round === "BUY") {
    const tile = head.tile;
    if (tile === undefined) return { state: next, events: [] };
    const price = TILES[tile].price ?? 0;
    if (right === 0) return { state: next, events: [{ type: "missed", tile }] };
    if (ownerOf(tile, seats(next, table)) || next.cash < price) return { state: next, events: [{ type: "taken", tile }] };
    return { state: { ...next, cash: next.cash - price, plots: { ...next.plots, [tile]: now } }, events: [{ type: "bought", tile }] };
  }
  const amount = head.round === "QUIZ" ? right * RULES.quizPay : Math.max(RULES.rescueFloor, right * RULES.rescuePay);
  return { state: { ...next, cash: next.cash + amount }, events: [{ type: "paid", round: head.round, amount }] };
}

/** A mate turned out to be first on some of my plots: they go, and the price comes back. */
export function settle(state: TownState, table: Table): { state: TownState; lost: number[] } {
  const all = seats(state, table);
  const lost = Object.keys(state.plots).map(Number).filter((tile) => ownerOf(tile, all)?.id !== table.meId);
  if (lost.length === 0) return { state, lost };
  const plots = { ...state.plots };
  let cash = state.cash;
  for (const tile of lost) {
    delete plots[tile];
    cash += TILES[tile].price ?? 0;
  }
  return { state: { ...state, cash, plots }, lost };
}
