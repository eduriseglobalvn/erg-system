import { describe, expect, it } from "vitest";

import { CHEST, HIT, LIGHTNING, MISS, ROCK, cellName, describeFired, describeTaken, firstFree, isSunk, moveAim, newShells, newShots, newlySunk, rocksOf, secondsLeft, shipsAfloat, targetOf, type SeaBoard, type SeaRival, type SeaShell, type SeaView } from "@/features/games/sea/engine/sea-view";

const SIDE = 8;
const CELLS = SIDE * SIDE;
const board = (shots: Record<number, number>, ships: number[][] = [], no = 1): SeaBoard => ({ side: SIDE, no, ships, shot: Array.from({ length: CELLS }, (_, cell) => shots[cell] ?? 0) });

describe("sea view", () => {
  it("names a square by column letter and row", () => {
    expect(cellName(0, SIDE)).toBe("A1");
    expect(cellName(7, SIDE)).toBe("H1");
    expect(cellName(8 * 4 + 2, SIDE)).toBe("C5");
    expect(cellName(63, SIDE)).toBe("H8");
  });

  it("finds the shots that landed since the last look", () => {
    expect(newShots(board({ 3: MISS }), board({ 3: MISS, 9: HIT, 20: MISS, 30: CHEST }))).toEqual([{ cell: 9, hit: true, chest: false }, { cell: 20, hit: false, chest: false }, { cell: 30, hit: false, chest: true }]);
  });

  it("replays nothing on the first look or on a new fleet", () => {
    expect(newShots(null, board({ 3: MISS }))).toEqual([]);
    expect(newShots(board({ 3: MISS }), board({ 5: HIT }, [], 2))).toEqual([]);
    expect(newlySunk(null, board({ 0: HIT, 1: HIT }, [[0, 1]]))).toEqual([]);
  });

  it("tells when a ship is down, and which ones just went down", () => {
    const ships = [[0, 1], [10, 18, 26]];
    const before = board({ 0: HIT, 10: HIT }, ships);
    const after = board({ 0: HIT, 1: HIT, 10: HIT }, ships);
    expect(isSunk(before, ships[0])).toBe(false);
    expect(isSunk(after, ships[0])).toBe(true);
    expect(newlySunk(before, after)).toEqual([[0, 1]]);
    expect(newlySunk(after, after)).toEqual([]);
    expect(shipsAfloat(after)).toBe(1);
  });

  it("finds a ship the target lost: the server only sends it once it is sunk", () => {
    expect(newlySunk(board({ 0: HIT }), board({ 0: HIT, 1: HIT }, [[0, 1]]))).toEqual([[0, 1]]);
  });

  it("moves the aim with the arrows and stops at the edge", () => {
    expect(moveAim(0, "ArrowLeft", SIDE)).toBe(0);
    expect(moveAim(0, "ArrowUp", SIDE)).toBe(0);
    expect(moveAim(0, "ArrowRight", SIDE)).toBe(1);
    expect(moveAim(0, "ArrowDown", SIDE)).toBe(8);
    expect(moveAim(63, "ArrowRight", SIDE)).toBe(63);
    expect(moveAim(63, "ArrowDown", SIDE)).toBe(63);
    expect(moveAim(10, "Enter", SIDE)).toBeNull();
  });

  it("starts the aim on a free square near the middle", () => {
    expect(firstFree(board({}).shot, SIDE)).toBe(27);
    expect(firstFree(board({ 27: MISS }).shot, SIDE)).toBe(28);
    expect(firstFree(Array.from({ length: CELLS }, () => MISS), SIDE)).toBeNull();
  });

  it("never aims at a rock, and knows where the rocks are", () => {
    expect(firstFree(board({ 27: ROCK }).shot, SIDE)).toBe(28);
    expect(rocksOf(board({ 27: ROCK, 3: MISS, 5: ROCK }).shot)).toEqual([5, 27]);
  });

  it("counts the seconds left, never below zero", () => {
    expect(secondsLeft(20_000, 500)).toBe(20);
    expect(secondsLeft(20_000, 19_001)).toBe(1);
    expect(secondsLeft(20_000, 25_000)).toBe(0);
  });

  const rival = (id: string, more: Partial<SeaRival> = {}): SeaRival => ({ id, name: id, online: true, answered: false, ready: true, score: 0, pet: "", no: 1, down: false, shot: [], sunk: [], ...more });
  const view = (more: Partial<SeaView>): SeaView => ({ table: 1, side: SIDE, level: 1, sizes: [5, 4, 3, 2], turnsLeft: 3, champions: [], radars: 0, bigShells: 0, scans: [], turn: 1, phase: "FIRE", deadline: 0, score: 0, streak: 0, right: true, shells: 2, ready: true, pet: "", mine: { no: 1, ships: [], shot: [] }, rivals: [], shots: [], ...more });

  it("looks at the chosen rival, and at the next one when nothing is left to hit there", () => {
    const rivals = [rival("a"), rival("b"), rival("c")];
    expect(targetOf(view({ rivals }), null).id).toBe("a");
    expect(targetOf(view({ rivals }), "b").id).toBe("b");
    const down = [rival("a", { online: false }), rival("b", { down: true }), rival("c")];
    expect(targetOf(view({ rivals: down }), "b").id).toBe("c");
    expect(targetOf(view({ rivals: down, shells: 0 }), "b").id).toBe("b");
    expect(targetOf(view({ rivals: [rival("a", { down: true })] }), null).id).toBe("a");
  });

  const shell = (cell: number, more: Partial<SeaShell> = {}): SeaShell => ({ by: "me", to: "b", cell, hit: false, sunk: false, ...more });
  it("finds the shells fired since the last look, also over a new turn", () => {
    expect(newShells(null, view({ shots: [shell(1)] }))).toEqual([]);
    expect(newShells(view({ shots: [shell(1)] }), view({ shots: [shell(1), shell(2)] }))).toEqual([shell(2)]);
    expect(newShells(view({ shots: [shell(1)] }), view({ turn: 2, shots: [shell(3)] }))).toEqual([shell(3)]);
  });

  it("tells treasure from water, and lightning from a rival", () => {
    expect(describeFired([shell(0, { chest: true })], SIDE, () => "")).toBe("Bạn bắn: A1 trúng rương vàng.");
    expect(describeTaken([shell(0, { by: LIGHTNING, hit: true })], SIDE, () => "Máy")).toBe("Sét đánh biển của bạn: A1 trúng.");
  });

  it("puts shells into words", () => {
    const names = (id: string) => ({ b: "Bình", c: "Chi" })[id] ?? "";
    expect(describeFired([], SIDE, names)).toBeNull();
    expect(describeFired([shell(9, { hit: true }), shell(20, { to: "c" })], SIDE, names)).toBe("Bạn bắn: B2 trúng (Bình), E3 trượt (Chi).");
    expect(describeTaken([shell(0, { by: "c", to: "me", hit: true, sunk: true })], SIDE, names)).toBe("Chi bắn bạn: A1 chìm mất 1 tàu.");
  });
});
