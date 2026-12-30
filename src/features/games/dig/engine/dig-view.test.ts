import { describe, expect, it } from "vitest";

import { HIDDEN, MINE, beside, describeChange, describeSpot, isCamp, isNext } from "@/features/games/dig/engine/dig-view";
import type { DigData } from "@/features/games/game-types";

// 3 wide, 5 long: row 0 holds the chest, row 4 is the shore, and both are camps.
const field: DigData = {
  level: 1, cols: 3, rows: 5, campEvery: 4, at: 13, scans: 0, used: 0, blasts: 0, blast: -1, done: false, place: 0, gained: 0, score: 0,
  cells: [HIDDEN, HIDDEN, HIDDEN, HIDDEN, HIDDEN, HIDDEN, HIDDEN, MINE, HIDDEN, HIDDEN, 1, HIDDEN, 0, 1, 1],
};

describe("the minefield as the screen reads it", () => {
  it("knows the camps: the shore, every fourth row from it, and the row of the chest", () => {
    expect([0, 1, 2, 3, 4].map((row) => isCamp(field, row))).toEqual([true, false, false, false, true]);
    expect(isCamp({ cols: 6, rows: 9, campEvery: 4 }, 4)).toBe(true);
  });

  it("finds the square one step away and stops at the edge", () => {
    expect(beside(field, 0, -1)).toBe(10);
    expect(beside(field, -1, 0)).toBe(12);
    expect(beside(field, 0, 1)).toBe(-1);
    expect(beside({ ...field, at: 14 }, 1, 0)).toBe(-1);
  });

  it("takes a step only to a square side by side", () => {
    expect(isNext(field, 10)).toBe(true);
    expect(isNext(field, 14)).toBe(true);
    expect(isNext(field, 9)).toBe(false);
    expect(isNext(field, 7)).toBe(false);
    // The last square of a row is not next to the first of the following one.
    expect(isNext({ ...field, at: 11 }, 12)).toBe(false);
  });

  it("says where the player stands and what is around", () => {
    expect(describeSpot(field)).toBe("Hàng 1 trên 5. Ô bạn đứng ghi số 1. Phía trước: an toàn, số 1. Trái: an toàn, số 0. Phải: an toàn, số 1. Phía sau: hết bãi.");
    expect(describeSpot({ ...field, at: 10 })).toContain("Phía trước: có mìn");
  });

  it("says what happened: a blast, a scan, a camp, the chest, a new field", () => {
    expect(describeChange(field, { ...field, blasts: 1, blast: 7 })).toContain("Bùm");
    expect(describeChange(field, { ...field, used: 1 })).toContain("Máy dò");
    expect(describeChange({ ...field, at: 3 }, { ...field, at: 0 })).toContain("trại");
    expect(describeChange(field, { ...field, done: true, place: 2, gained: 160 })).toBe("Mở được rương! Về thứ 2, được 160 điểm.");
    expect(describeChange(field, { ...field, level: 2 })).toContain("Bãi 2");
    expect(describeChange(field, { ...field, at: 10 })).toBe("Ô này ghi 1: có 1 quả mìn nằm sát bên.");
    expect(describeChange(field, { ...field, at: 12 })).toBeNull();
  });
});
