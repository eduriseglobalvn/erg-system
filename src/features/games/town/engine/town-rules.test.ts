import { describe, expect, it } from "vitest";

import { CARDS, TILES, TILE_COUNT, tileCell, SIDE } from "@/features/games/town/engine/town-board";
import { advance, decide, finishRound, firstState, netWorth, pay, rollDice, RULES, settle, takeTurn, type Table, type TownState } from "@/features/games/town/engine/town-rules";
import { ownerOf, readTownMessage, rentDue, rentOf, type Seat } from "@/features/games/town/engine/town-table";

const alone: Table = { meId: "me", mates: [] };
const mate = (plots: Record<number, number>, online = true): Seat => ({ id: "mate", plots, online });
const withMate = (plots: Record<number, number>, online = true): Table => ({ meId: "me", mates: [mate(plots, online)] });
const at = (pos: number, more: Partial<TownState> = {}): TownState => ({ ...firstState(), pos, ...more });
/** Dice that add up to `steps`. */
const dice = (steps: number): [number, number] => [Math.floor(steps / 2), Math.ceil(steps / 2)];
const firstCard = () => 0;
const cardRng = (text: string) => () => (CARDS.findIndex((card) => card.text.includes(text)) + 0.5) / CARDS.length;

describe("the board", () => {
  it("has 24 squares on the edge of a 7 x 7 grid, each on its own cell", () => {
    expect(TILE_COUNT).toBe(24);
    const cells = TILES.map((_, index) => tileCell(index));
    expect(new Set(cells.map(({ col, row }) => `${col},${row}`)).size).toBe(24);
    expect(cells.every(({ col, row }) => col === 0 || row === 0 || col === SIDE - 1 || row === SIDE - 1)).toBe(true);
    expect([0, 6, 12, 18].map(tileCell)).toEqual([{ col: 6, row: 6 }, { col: 0, row: 6 }, { col: 0, row: 0 }, { col: 6, row: 0 }]);
  });

  it("has four subjects of three plots", () => {
    const count = (group: string) => TILES.filter((tile) => tile.kind === "plot" && tile.group === group).length;
    expect(["math", "lang", "science", "arts"].map(count)).toEqual([3, 3, 3, 3]);
    expect(TILES.filter(({ kind }) => kind === "plot")).toHaveLength(12);
  });
});

describe("dice and moving", () => {
  it("rolls two dice from 1 to 6", () => {
    expect(rollDice(() => 0)).toEqual([1, 1]);
    expect(rollDice(() => 0.999)).toEqual([6, 6]);
  });

  it("counts a lap when the gate is reached or passed, never when going back", () => {
    expect(advance(20, 6)).toEqual({ pos: 2, laps: 1 });
    expect(advance(20, 4)).toEqual({ pos: 0, laps: 1 });
    expect(advance(1, -3)).toEqual({ pos: 22, laps: 0 });
    expect(advance(3, 5)).toEqual({ pos: 8, laps: 0 });
  });

  it("asks the three gate questions after a lap", () => {
    const { state } = takeTurn(at(20), dice(10), alone, firstCard);
    expect(state.pos).toBe(6);
    expect(state.laps).toBe(1);
    expect(state.queue).toEqual([{ kind: "round", round: "QUIZ" }]);
  });
});

describe("buying", () => {
  it("offers a free plot, and buying it takes one right answer", () => {
    const landed = takeTurn(at(0), dice(3), alone, firstCard).state;
    expect(landed.queue).toEqual([{ kind: "offer", tile: 3 }]);
    expect(decide(landed, false).queue).toEqual([]);

    const asked = decide(landed, true);
    expect(asked.queue).toEqual([{ kind: "round", round: "BUY", tile: 3 }]);
    expect(finishRound(asked, 0, alone, 50).events).toEqual([{ type: "missed", tile: 3 }]);
    const { state, events } = finishRound(asked, 1, alone, 50);
    expect(events).toEqual([{ type: "bought", tile: 3 }]);
    expect(state.plots).toEqual({ 3: 50 });
    expect(state.cash).toBe(RULES.startCash - 120);
    expect(netWorth(state)).toBe(RULES.startCash);
  });

  it("makes no offer to a player who cannot afford the plot", () => {
    const { state, events } = takeTurn(at(0, { cash: 90 }), dice(3), alone, firstCard);
    expect(state.queue).toEqual([]);
    expect(events).toEqual([{ type: "poor", tile: 3 }]);
  });

  it("does not sell a plot a mate bought while the question was open", () => {
    const asked = at(3, { queue: [{ kind: "round", round: "BUY", tile: 3 }] });
    const { state, events } = finishRound(asked, 1, withMate({ 3: 10 }), 50);
    expect(events).toEqual([{ type: "taken", tile: 3 }]);
    expect(state.cash).toBe(RULES.startCash);
  });

  it("gives a plot two players claimed to the earlier one, and the other gets the price back", () => {
    const mine = at(3, { cash: 480, plots: { 3: 50, 5: 60 } });
    expect(settle(mine, withMate({ 3: 51 })).lost).toEqual([]);
    const { state, lost } = settle(mine, withMate({ 3: 49 }));
    expect(lost).toEqual([3]);
    expect(state.plots).toEqual({ 5: 60 });
    expect(state.cash).toBe(600);
    // The same moment: the lower id holds it.
    expect(ownerOf(3, [{ id: "b", plots: { 3: 7 }, online: true }, { id: "a", plots: { 3: 7 }, online: true }])?.id).toBe("a");
  });
});

describe("rent", () => {
  it("is a quarter of the price, doubled once the owner has the whole subject", () => {
    expect(rentOf(1, { 1: 0 })).toBe(25);
    expect(rentOf(1, { 1: 0, 3: 0, 5: 0 })).toBe(50);
    expect(rentOf(0, {})).toBe(0);
  });

  it("goes to the mate who owns the square", () => {
    const { state, events } = takeTurn(at(0), dice(3), withMate({ 3: 10 }), firstCard);
    expect(events).toEqual([{ type: "rent", to: "mate", tile: 3, amount: 30 }]);
    expect(state.cash).toBe(RULES.startCash - 30);
    expect(state.queue).toEqual([]);
  });

  it("is not charged while the owner is away", () => {
    const { state, events } = takeTurn(at(0), dice(3), withMate({ 3: 10 }, false), firstCard);
    expect(events).toEqual([{ type: "away", tile: 3 }]);
    expect(state.cash).toBe(RULES.startCash);
  });

  it("pays the owner a little for visiting their own plot", () => {
    const { state, events } = takeTurn(at(0, { plots: { 3: 10 } }), dice(3), alone, firstCard);
    expect(events).toEqual([{ type: "income", tile: 3, amount: 30 }]);
    expect(state.cash).toBe(RULES.startCash + 30);
  });
});

describe("going broke", () => {
  it("sells plots, cheapest first, to pay a debt", () => {
    const { state, sold, broke, paid } = pay(at(0, { cash: 10, plots: { 1: 0, 23: 0 } }), 50);
    expect(sold).toEqual([1]);
    expect(state.cash).toBe(10 - 50 + 50);
    expect(state.plots).toEqual({ 23: 0 });
    expect({ broke, paid }).toEqual({ broke: false, paid: 50 });
  });

  it("leaves a player who cannot pay with nothing but rescue questions, and the owner gets what there was", () => {
    const poor = at(19, { cash: 20, plots: { 1: 0 }, queue: [] });
    const { state, events } = takeTurn(poor, dice(4), withMate({ 19: 0, 21: 0, 23: 0 }), firstCard);
    expect(state).toMatchObject({ pos: 23, cash: 0, plots: {}, queue: [{ kind: "round", round: "RESCUE" }] });
    expect(events).toEqual([{ type: "rent", to: "mate", tile: 23, amount: 70 }, { type: "sold", tiles: [1] }, { type: "broke" }]);

    const none = finishRound(state, 0, alone, 0);
    expect(none.state.cash).toBe(RULES.rescueFloor);
    expect(finishRound(state, 3, alone, 0).state.cash).toBe(300);
    expect(none.state.queue).toEqual([]);
  });
});

describe("special squares", () => {
  it("asks three questions at the library and pays for each right one", () => {
    const { state } = takeTurn(at(0), dice(4), alone, firstCard);
    expect(state.queue).toEqual([{ kind: "round", round: "QUIZ" }]);
    const paid = finishRound(state, 2, alone, 0);
    expect(paid.state.cash).toBe(RULES.startCash + 120);
    expect(paid.events).toEqual([{ type: "paid", round: "QUIZ", amount: 120 }]);
  });

  it("charges the canteen fee", () => {
    const { state, events } = takeTurn(at(5), dice(4), alone, firstCard);
    expect(events).toEqual([{ type: "fee", tile: 9, amount: 60 }]);
    expect(state.cash).toBe(RULES.startCash - 60);
  });

  it("takes the bus to the gate, which counts as a lap", () => {
    const { state, events } = takeTurn(at(14), dice(4), alone, firstCard);
    expect(events).toEqual([{ type: "bus" }]);
    expect(state).toMatchObject({ pos: 0, laps: 1, queue: [{ kind: "round", round: "QUIZ" }] });
  });

  it("draws one card: money, or steps that land on the next square", () => {
    const gift = takeTurn(at(0), dice(2), alone, cardRng("học bổng"));
    expect(gift.state.cash).toBe(RULES.startCash + 120);

    const back = takeTurn(at(0), dice(2), alone, cardRng("Lùi 3"));
    expect(back.state.pos).toBe(23);
    expect(back.state.laps).toBe(0);
    expect(back.state.queue).toEqual([{ kind: "offer", tile: 23 }]);

    // From the box at 22, two steps on reach the gate.
    const on = takeTurn(at(20), dice(2), alone, cardRng("Tiến 2"));
    expect(on.state).toMatchObject({ pos: 0, laps: 1, queue: [{ kind: "round", round: "QUIZ" }] });
  });
});

describe("messages of a mate", () => {
  it("keeps only what a state can hold", () => {
    expect(readTownMessage({ kind: "state", pos: 4, cash: 120.7, plots: { 3: 10, 4: 10, 99: 1, x: 2 } })).toEqual({ kind: "state", pos: 4, cash: 120, plots: { 3: 10 } });
    expect(readTownMessage({ kind: "state", pos: 24, cash: 1, plots: {} })).toBeNull();
    expect(readTownMessage({ kind: "state", pos: 1, cash: -5, plots: {} })).toBeNull();
    expect(readTownMessage("state")).toBeNull();
    expect(readTownMessage({ kind: "rent", to: "me", tile: 3, amount: 30 })).toEqual({ kind: "rent", to: "me", tile: 3, amount: 30 });
  });

  it("credits rent only for my own square and never more than it charges", () => {
    const me: Seat = { id: "me", plots: { 3: 10 }, online: true };
    expect(rentDue({ kind: "rent", to: "me", tile: 3, amount: 30 }, me)).toBe(30);
    expect(rentDue({ kind: "rent", to: "me", tile: 3, amount: 9000 }, me)).toBe(30);
    expect(rentDue({ kind: "rent", to: "me", tile: 5, amount: 30 }, me)).toBe(0);
    expect(rentDue({ kind: "rent", to: "other", tile: 3, amount: 30 }, me)).toBe(0);
  });
});
