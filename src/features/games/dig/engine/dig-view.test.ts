import { describe, expect, it } from "vitest";

import { CRAB, PLAIN, around, describeCell, describeChange, step } from "@/features/games/dig/engine/dig-view";
import type { DigData } from "@/features/games/game-types";

const beach = (cells: number[], more: Partial<DigData> = {}): DigData => ({ level: 1, side: 3, cells, moves: 3, matched: 0, numbers: 2, done: false, score: 0, ...more });
const P = PLAIN;

describe("dig view", () => {
  it("counts the crabs on the eight squares around one, not the square itself", () => {
    const view = beach([CRAB, 2, P, P, CRAB, P, P, P, CRAB]);
    expect(around(view, 1)).toBe(2);
    expect(around(view, 4)).toBe(2);
    expect(around(view, 6)).toBe(1);
    expect(around(view, 2)).toBe(1);
  });

  it("stops the cursor at the edges", () => {
    expect(step(0, -1, 0, 3)).toBe(0);
    expect(step(0, 1, 1, 3)).toBe(4);
    expect(step(8, 1, 1, 3)).toBe(8);
  });

  it("says a square in words, by number and not by colour", () => {
    const view = beach([CRAB, 2, P, P, CRAB, P, 1, P, P]);
    expect(describeCell(view, 1)).toBe("Hàng 1, cột 2: số 2, đang có 2 con cua kề bên, đã khớp");
    expect(describeCell(view, 6)).toContain("đang có 1 con cua kề bên, đã khớp");
    expect(describeCell(beach([CRAB, 2, P, P, P, P, P, P, P]), 1)).toContain("chưa khớp");
    expect(describeCell(view, 0)).toContain("một con cua");
    expect(describeCell(view, 5)).toBe("Hàng 2, cột 3: cát trống");
  });

  it("tells what a move did and stays quiet when no crab moved", () => {
    const before = beach([CRAB, 2, P, P, P, P, P, P, P], { matched: 0 });
    expect(describeChange(before, { ...before, moves: 6 })).toBeNull();
    expect(describeChange(null, before)).toBeNull();
    const moved = [P, 2, CRAB, P, CRAB, P, P, P, P];
    expect(describeChange(before, beach(moved, { matched: 1 }))).toBe("Hay lắm! Đã khớp 1/2 số.");
    expect(describeChange(beach(moved, { matched: 1 }), before)).toContain("Lệch mất rồi");
    expect(describeChange(before, beach(moved, { matched: 2, done: true }))).toContain("Thưởng lớn");
    expect(describeChange(before, beach([P, P], { level: 2 }))).toContain("Bãi số 2");
  });
});
