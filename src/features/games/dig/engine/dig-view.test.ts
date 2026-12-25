import { describe, expect, it } from "vitest";

import { COVERED, CRAB, FLAG, crabsLeft, describeCell, describeChange, step, uncovered } from "@/features/games/dig/engine/dig-view";
import type { DigData } from "@/features/games/game-types";

const beach = (cells: number[], more: Partial<DigData> = {}): DigData => ({ level: 1, side: 3, crabs: 2, cells, spades: 3, left: 5, score: 0, ...more });
const C = COVERED;

describe("dig view", () => {
  it("finds the squares dug since the last view, with their distance from the dig", () => {
    const before = beach([C, C, C, C, C, C, C, C, C]);
    const now = beach([0, 1, C, 1, 2, C, C, C, C]);
    expect(uncovered(before, now, 0)).toEqual([{ cell: 0, ring: 0 }, { cell: 1, ring: 1 }, { cell: 3, ring: 1 }, { cell: 4, ring: 1 }]);
  });

  it("animates nothing on a first view or a new beach", () => {
    const now = beach([0, 1, C, 1, 2, C, C, C, C]);
    expect(uncovered(null, now, 0)).toEqual([]);
    expect(uncovered(beach([C, C, C, C, C, C, C, C, C], { level: 2 }), now, 0)).toEqual([]);
  });

  it("stops the cursor at the edges", () => {
    expect(step(0, -1, 0, 3)).toBe(0);
    expect(step(0, 1, 1, 3)).toBe(4);
    expect(step(8, 1, 1, 3)).toBe(8);
  });

  it("counts flags and dug crabs against the crabs left", () => {
    expect(crabsLeft(beach([FLAG, CRAB, C, C, C, C, C, C, C]))).toBe(0);
  });

  it("says a square in words, by number and not by colour", () => {
    const view = beach([2, FLAG, C, CRAB, 0, C, C, C, C]);
    expect(describeCell(view, 0)).toBe("Hàng 1, cột 1: số 2, có 2 con cua xung quanh");
    expect(describeCell(view, 1)).toContain("đã cắm cờ");
    expect(describeCell(view, 3)).toContain("cua kẹp");
    expect(describeCell(view, 5)).toBe("Hàng 2, cột 3: chưa đào");
  });

  it("tells a crab from a safe dig", () => {
    const before = beach([C, C, C, C, C, C, C, C, C]);
    expect(describeChange(before, beach([CRAB, C, C, C, C, C, C, C, C]))).toContain("cua kẹp");
    expect(describeChange(before, beach([1, C, C, C, C, C, C, C, C]))).toBe("An toàn!");
    expect(describeChange(before, before)).toBeNull();
  });
});
