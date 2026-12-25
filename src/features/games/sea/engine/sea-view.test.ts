import { describe, expect, it } from "vitest";

import { CELLS, HIT, MISS, cellName, describeShots, firstFree, isSunk, moveAim, newShots, newlySunk, secondsLeft, shipsAfloat, type SeaBoard } from "@/features/games/sea/engine/sea-view";

const board = (shots: Record<number, number>, ships: number[][] = [], no = 1): SeaBoard => ({ no, ships, shot: Array.from({ length: CELLS }, (_, cell) => shots[cell] ?? 0) });

describe("sea view", () => {
  it("names a square by column letter and row", () => {
    expect(cellName(0)).toBe("A1");
    expect(cellName(7)).toBe("H1");
    expect(cellName(8 * 4 + 2)).toBe("C5");
    expect(cellName(63)).toBe("H8");
  });

  it("finds the shots that landed since the last look", () => {
    expect(newShots(board({ 3: MISS }), board({ 3: MISS, 9: HIT, 20: MISS }))).toEqual([{ cell: 9, hit: true }, { cell: 20, hit: false }]);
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
    expect(moveAim(0, "ArrowLeft")).toBe(0);
    expect(moveAim(0, "ArrowUp")).toBe(0);
    expect(moveAim(0, "ArrowRight")).toBe(1);
    expect(moveAim(0, "ArrowDown")).toBe(8);
    expect(moveAim(63, "ArrowRight")).toBe(63);
    expect(moveAim(63, "ArrowDown")).toBe(63);
    expect(moveAim(10, "Enter")).toBeNull();
  });

  it("starts the aim on a free square near the middle", () => {
    expect(firstFree(board({}).shot)).toBe(27);
    expect(firstFree(board({ 27: MISS }).shot)).toBe(28);
    expect(firstFree(Array.from({ length: CELLS }, () => MISS))).toBeNull();
  });

  it("counts the seconds left, never below zero", () => {
    expect(secondsLeft(20_000, 500)).toBe(20);
    expect(secondsLeft(20_000, 19_001)).toBe(1);
    expect(secondsLeft(20_000, 25_000)).toBe(0);
  });

  it("puts shots into words", () => {
    expect(describeShots([], 0, false)).toBeNull();
    expect(describeShots([{ cell: 9, hit: true }, { cell: 20, hit: false }], 1, false)).toBe("Bạn bắn: B2 trúng, E3 trượt. Chìm 1 tàu!");
    expect(describeShots([{ cell: 0, hit: true }], 1, true)).toBe("Bị bắn: A1 trúng. Bạn mất 1 tàu.");
  });
});
