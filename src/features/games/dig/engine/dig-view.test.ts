import { describe, expect, it } from "vitest";

import { FREE, HINT_NOTE, HOLE, LOCKED, MINE, around, describeCell, describeChange, middle, preview, step } from "@/features/games/dig/engine/dig-view";
import type { DigData } from "@/features/games/game-types";

const board = (cells: number[], more: Partial<DigData> = {}): DigData => ({ level: 1, side: 3, cells, keys: 0, moves: 0, par: 1, wrong: 1, done: false, gained: 0, score: 0, hint: null, ...more });
const [F, H, M, L] = [FREE, HOLE, MINE, LOCKED];

describe("dig view", () => {
  it("counts the mines on the eight squares around one, locked ones too, not the square itself", () => {
    const cells = [M, F, F, F, L, F, H, F, M];
    expect(around(cells, 3, 1)).toBe(2);
    expect(around(cells, 3, 4)).toBe(2);
    expect(around(cells, 3, 6)).toBe(1);
    expect(around(cells, 3, 2)).toBe(1);
  });

  it("shows the board as it would be with the mine in hand put down, and leaves it when that is no move", () => {
    const cells = [M, F, F, F, L, F, H, F, F];
    expect(preview(cells, 0, 8)).toEqual([F, F, F, F, L, F, H, F, M]);
    expect(preview(cells, 0, 4)).toBe(cells);
    expect(preview(cells, 0, 6)).toBe(cells);
    expect(preview(cells, 4, 8)).toBe(cells);
    expect(preview(cells, -1, 8)).toBe(cells);
  });

  it("walks the cursor over gaps and stops at the edges", () => {
    const cells = [F, H, F, F, F, F, H, F, F];
    expect(step(cells, 3, 0, 1, 0)).toBe(2);
    expect(step(cells, 3, 0, -1, 0)).toBe(0);
    expect(step(cells, 3, 3, 0, 1)).toBe(3);
    expect(step(cells, 3, 4, 1, 1)).toBe(8);
    expect(middle(cells, 3)).toBe(4);
    expect(middle([F, F, F, F, H, F, F, F, F], 3)).toBe(1);
  });

  it("says a square in words, by its number and not by its colour", () => {
    const view = board([M, F, F, F, L, F, H, F, F]);
    expect(describeCell(view, 1)).toBe("Hàng 1, cột 2: số 2, còn sai");
    expect(describeCell(view, 2)).toBe("Hàng 1, cột 3: số 1, đúng rồi");
    expect(describeCell(view, 0)).toContain("một quả mìn");
    expect(describeCell(view, 4)).toContain("bị khoá");
    expect(describeCell(view, 6)).toContain("không có ô");
    expect(describeCell(board([M, F, F, F, F, F, F, F, F]), 8)).toContain("ô trống");
  });

  it("tells what a move did and stays quiet when nothing moved", () => {
    const before = board([M, M, F, F, F, F, F, F, F], { wrong: 2 });
    expect(describeChange(null, before)).toBeNull();
    expect(describeChange(before, { ...before, keys: 1 })).toBeNull();
    const moved = [M, F, F, F, F, F, F, F, M];
    expect(describeChange(before, board(moved, { wrong: 1 }))).toBe("Tốt lắm! Còn 1 ô chưa về 1.");
    expect(describeChange(board(moved, { wrong: 1 }), before)).toContain("Ô sai nhiều hơn");
    expect(describeChange(before, board(moved, { wrong: 0, done: true, gained: 150 }))).toBe("Xong màn 1! Được 150 điểm.");
    expect(describeChange(before, { ...before, hint: [1, 8] })).toBe(HINT_NOTE);
    expect(describeChange(before, board([F, L], { level: 2 }))).toContain("ổ khoá");
    expect(describeChange(before, board([F, M], { level: 2 }))).toBe("Màn 2. Dời mìn để mọi con số đều là 1.");
  });
});
