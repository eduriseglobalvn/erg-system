import { describe, expect, it } from "vitest";

import { TILES, TILE_COUNT, tileCell } from "@/features/games/town/engine/town-board";
import { leastBid, readTable, tableClock, buildCost, rentAt } from "@/features/games/town/engine/town-table";
import { describeEvent } from "@/features/games/town/ui/town-copy";

const sent = {
  no: 2, turnNo: 5, active: "an", phase: "QUESTION", clock: 60_000, deadline: 80_000, dice: [3, 4], rerolled: false,
  seats: [{ id: "an", name: "An", pos: 7, cash: 500, worth: 640, energy: 2, shield: true, pet: "gautrucdo", petStage: 4, online: true }, { id: "binh", name: "Bình", pos: 39, cash: 800, worth: 800, energy: 0, shield: false, pet: null, petStage: 0, online: false }],
  plots: { "7": { owner: "an", level: 3, rent: 140 }, "1": { owner: "an", level: 1, rent: 20 }, "4": { owner: "an", level: 1, rent: 40 }, "99": { owner: "an", level: 1, rent: 1 } },
  ask: { purpose: "RENT", tile: 7, startsAt: 61_000, deadline: 81_000, rival: null, answered: ["binh"], question: { id: "q1" } },
  auction: { tile: 3, bid: 50, bidder: null, deadline: 70_000 },
  bell: { kind: "MARKET", until: 110_000 },
  events: [{ seq: 4, type: "rent", by: "binh", to: "an", tile: 7, amount: 70, off: 5 }, { type: "broken" }],
};

describe("readTable", () => {
  it("reads the table the server sent and drops what is not one", () => {
    const table = readTable(sent)!;
    expect(table.seats.map(({ name, pos, online }) => [name, pos, online])).toEqual([["An", 7, true], ["Bình", 39 % TILE_COUNT, false]]);
    expect(Object.keys(table.plots)).toEqual(["1", "4", "7"]);
    expect(table.ask).toMatchObject({ purpose: "RENT", answered: ["binh"], marks: null });
    expect(table.events).toHaveLength(1);
    expect(readTable({ seats: [] })).toBeNull();
    expect(readTable("town")).toBeNull();
  });

  it("stops the clock while the room stands still", () => {
    const table = readTable(sent)!;
    expect(tableClock(table, 1000, 3500, true)).toBe(62_500);
    expect(tableClock(table, 1000, 3500, false)).toBe(60_000);
  });

  it("knows what a level and a bid cost", () => {
    // A free square of 140: the square, then 70 a level. An owned one at level 1: only the levels.
    expect([1, 2, 3].map((level) => buildCost({ tile: 7, level: 0, step: 70 }, level))).toEqual([140, 210, 280]);
    expect([2, 3].map((level) => buildCost({ tile: 7, level: 1, step: 35 }, level))).toEqual([35, 70]);
    expect(readTable({ ...sent, deal: { kind: "TAKEOVER", tile: 7, level: 2, step: 70, cost: 420 } })?.deal).toEqual({ kind: "TAKEOVER", tile: 7, level: 2, step: 70, cost: 420 });
    expect(readTable(sent)?.deal).toBeNull();
    expect(leastBid({ bid: 50, bidder: null })).toBe(50);
    expect(leastBid({ bid: 50, bidder: "an" })).toBe(60);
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
    expect([0, 10, 20, 30].map((corner) => TILES[corner].kind)).toEqual(["gate", "canteen", "express", "recess"]);
    expect([4, 14, 24, 34].every((stop) => TILES[stop].kind === "bus")).toBe(true);
    expect(new Set(TILES.map((_, index) => Object.values(tileCell(index)).join())).size).toBe(40);
  });
});

describe("describeEvent", () => {
  const nameOf = (id: string) => ({ an: "An", binh: "Bình" })[id] ?? "?";
  it("says what happened in the words of the game", () => {
    expect(describeEvent(readTable(sent)!.events[0], nameOf)).toBe("Bình trả An 70 xu tiền thuê Góc Thơ ca (đúng nên bớt 5%)");
    expect(describeEvent({ seq: 1, type: "duel", by: "an", rival: "binh", winner: "", amount: 0 }, nameOf)).toBe("Sân khấu: hoà, không ai mất xu");
    expect(describeEvent({ seq: 2, type: "bell", kind: "GOLD" }, nameOf)).toBe("Chuông reo: Giờ vàng!");
    expect(describeEvent({ seq: 3, type: "rolled", by: "an", dice: [1, 2] }, nameOf)).toBeNull();
  });
});
