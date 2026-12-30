import { describe, expect, it } from "vitest";

import { CARDS, HAND_CARDS, TILES, TILE_COUNT, tileCell } from "@/features/games/town/engine/town-board";
import { buildCost, leastBid, meetingOf, readTable, rentAt, roundEvents, saleOf, tableClock } from "@/features/games/town/engine/town-table";
import { groupsWon } from "@/features/games/town/student/town-trade";
import { payment, stageView } from "@/features/games/town/student/use-town-stage";
import { askCopy, describeEvent, HAND, tellEvent } from "@/features/games/town/ui/town-copy";

const seat = { cash: 800, worth: 800, debt: 0, energy: 0, shield: false, detained: false, freeStreak: 0, wrongs: 0, rolled: true, set: true, dice: [3, 4], nudge: -1, answered: false, right: null, online: true };
const sent = {
  no: 2, round: 5, phase: "WALK", clock: 60_000, deadline: 80_000, rush: true,
  seats: [{ ...seat, id: "an", name: "An", pos: 7, wrongs: 4, pet: "gautrucdo", petStage: 4 }, { ...seat, id: "binh", name: "Bình", pos: 10, detained: true, right: false, pet: "", petStage: 0, online: false }],
  plots: { "1": { owner: "an", level: 1, rent: 20 }, "3": { owner: "an", level: 1, rent: 20 }, "5": { owner: "binh", level: 2, rent: 60 }, "99": { owner: "an", level: 1, rent: 1 } },
  hand: ["SWAP", "UNKNOWN"], played: false, offered: true, rerolled: false, bail: 160,
  ask: { purpose: "RENT", tile: 7, startsAt: 61_000, deadline: 81_000, rival: null, with: ["binh"], no: 1, answered: false, question: { id: "q1" } },
  auction: { tile: 3, bid: 50, bidder: null, deadline: 70_000 },
  offers: [{ id: 9, from: "binh", to: "an", give: [5], want: [1, 99], cash: -40, until: 65_000 }],
  bell: { kind: "MARKET", until: 110_000 },
  events: [
    { seq: 1, type: "salary", by: "an", amount: 200 }, { seq: 2, type: "rolled", by: "an", dice: [3, 4] }, { seq: 3, type: "moved", by: "binh", from: 20, to: 30 },
    { seq: 4, type: "rent", by: "binh", to: "an", tile: 7, amount: 70, off: 5 }, { type: "broken" },
  ],
};
const table = readTable(sent)!;
const nameOf = (id: string) => ({ an: "An", binh: "Bình" })[id] ?? "?";

describe("readTable", () => {
  it("reads the table the server sent and drops what is not one", () => {
    expect(table.seats.map(({ name, pos, online, steps }) => [name, pos, online, steps])).toEqual([["An", 7, true, 6], ["Bình", 10, false, 6]]);
    expect(table.seats.map(({ right }) => right)).toEqual([null, false]);
    expect(Object.keys(table.plots)).toEqual(["1", "3", "5"]);
    expect(table.hand).toEqual(["SWAP"]);
    expect(table.ask).toMatchObject({ purpose: "RENT", with: ["binh"], answered: false });
    expect(table.offers[0]).toMatchObject({ give: [5], want: [1], cash: -40 });
    expect(table.events).toHaveLength(4);
    expect(readTable({ seats: [] })).toBeNull();
    expect(readTable("town")).toBeNull();
  });

  it("tells who meets on one square, the own meeting first", () => {
    const at = (id: string, pos: number, more = {}) => ({ ...table.seats[0], id, pos, ...more });
    const seats = [at("an", 7), at("binh", 7), at("chi", 3), at("me", 3)];
    expect(meetingOf({ seats, plots: table.plots }, "me")).toEqual({ tile: 3, ids: ["me", "chi"], race: false });
    expect(meetingOf({ seats, plots: {} }, "?")).toEqual({ tile: 7, ids: ["an", "binh"], race: true });
    expect(meetingOf({ seats: [at("an", 10), at("binh", 10, { detained: true }), at("chi", 20, { flying: true }), at("me", 20)], plots: {} }, "me")).toBeNull();
  });

  it("stops the clock while the room stands still", () => {
    expect(tableClock(table, 1000, 3500, true)).toBe(62_500);
    expect(tableClock(table, 1000, 3500, false)).toBe(60_000);
  });

  it("tells the story of this round only", () => {
    expect(roundEvents(table).map(({ type }) => type)).toEqual(["moved", "rent"]);
  });

  it("knows what a level, a bid and a sale are worth", () => {
    // A free square of 140: the square, then 70 a level. An owned one at level 1: only the levels.
    expect([1, 2, 3].map((level) => buildCost({ tile: 7, level: 0, step: 70 }, level))).toEqual([140, 210, 280]);
    expect([2, 3].map((level) => buildCost({ tile: 7, level: 1, step: 35 }, level))).toEqual([35, 70]);
    const deal = { kind: "TAKEOVER", tile: 7, level: 2, most: 2, step: 70, cost: 420 };
    expect(readTable({ ...sent, deal })?.deal).toEqual(deal);
    expect(table.deal).toBeNull();
    expect(leastBid({ bid: 50, bidder: null })).toBe(50);
    expect(leastBid({ bid: 50, bidder: "an" })).toBe(60);
    expect([1, 2, 3].map((level) => saleOf(7, level))).toEqual([70, 35, 35]);
  });
});

describe("rentAt", () => {
  it("grows with the level as on the server: a fifth of the price, then 2.5 and 5 times that", () => {
    expect([1, 2, 3].map((level) => rentAt(1, level))).toEqual([20, 50, 100]);
    expect([1, 2, 3].map((level) => rentAt(39, level))).toEqual([84, 210, 420]);
  });
});

describe("the board", () => {
  it("has the squares of the server's board, each on its own cell of the ring", () => {
    expect(TILE_COUNT).toBe(40);
    expect(TILES.filter(({ kind }) => kind === "plot")).toHaveLength(24);
    expect([0, 10, 20, 30].map((corner) => TILES[corner].kind)).toEqual(["gate", "detention", "express", "recess"]);
    expect([4, 14, 24, 34].every((stop) => TILES[stop].kind === "bus")).toBe(true);
    expect(new Set(TILES.map((_, index) => Object.values(tileCell(index)).join())).size).toBe(40);
  });
});

describe("stageView", () => {
  it("sends a piece by the square its dice led to, and gives everybody a PET", () => {
    const { tokens, plots } = stageView(table, "an");
    expect(tokens.map(({ pos, via, me, mood }) => [pos, via, me, mood])).toEqual([[7, null, true, "idle"], [10, 30, false, "sad"]]);
    expect(tokens.map(({ pet }) => pet)).toEqual([{ species: "gautrucdo", stage: 4 }, { species: "meo", stage: 1 }]);
    expect(plots[5]).toEqual({ seat: 1, level: 2, rent: 60 });
    // Once the walk is over a card may move the piece: then it goes there straight.
    expect(stageView({ ...table, phase: "ROLL" }, "an").tokens[1].via).toBeNull();
  });

  it("lets the coins fly from who pays to who gets them", () => {
    expect(payment(table.events[3])).toEqual({ from: "binh", to: "an" });
    expect(payment(table.events[0])).toEqual({ from: null, to: "an" });
    expect(payment({ seq: 5, type: "duel", ids: ["an", "binh"], winner: "binh", amount: 100 })).toEqual({ from: "an", to: "binh" });
    expect(payment({ seq: 6, type: "duel", ids: ["an", "binh"], winner: "", amount: 0 })).toBeNull();
  });
});

describe("groupsWon", () => {
  it("names the group a trade completes, and none that it breaks", () => {
    expect(groupsWon(table, "an", [5], [])).toEqual(["Toán"]);
    expect(groupsWon(table, "an", [5], [1])).toEqual([]);
    expect(groupsWon(table, "binh", [1], [5])).toEqual([]);
  });
});

describe("the words of the game", () => {
  it("says what happened", () => {
    expect(describeEvent(table.events[3], nameOf)).toBe("Bình trả An 70 xu tiền thuê Góc Thơ ca (đúng nên bớt 5%)");
    expect(describeEvent({ seq: 1, type: "duel", ids: ["an", "binh"], winner: "", amount: 0 }, nameOf)).toBe("Đấu tay đôi hoà, không ai mất xu");
    expect(describeEvent({ seq: 2, type: "bell", kind: "MARKET" }, nameOf)).toBe("Chuông reo: Chợ phiên!");
    expect(describeEvent(table.events[1], nameOf)).toBeNull();
    // Paying the way out is told once.
    expect(tellEvent({ seq: 3, type: "freed", by: "an", how: "PAID" }, nameOf)).toBeNull();
    expect(describeEvent({ seq: 4, type: "card", by: "an", card: CARDS.length + HAND_CARDS.indexOf("SWAP") }, nameOf)).toBe(`An rút được thẻ ${HAND.SWAP.name}`);
  });

  it("tells a player whom they are up against", () => {
    expect(askCopy({ purpose: "BUY", tile: 17 }, "Khoa", 0).BUY.title).toBe("Tranh mua · Phòng Địa lí");
    expect(askCopy({ purpose: "BUY", tile: 17 }, "", 0).BUY.title).toBe("Mua ô đất · Phòng Địa lí");
    expect(askCopy({ purpose: "FEE", tile: 6 }, "Khoa", 0).FEE.hint).toContain("Đấu tay đôi với Khoa");
    expect(askCopy({ purpose: "JAIL", tile: 10 }, "", 2).JAIL.title).toBe("Phòng giám thị · đúng 2/3 câu");
  });
});
