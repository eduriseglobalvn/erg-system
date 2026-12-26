import { describe, expect, it } from "vitest";

import { blockAt, blockCells, levelOf, LEVELS } from "@/features/games/sea/engine/sea-levels";

describe("sea levels", () => {
  it("has ten, and stays at the ends for any other number", () => {
    expect(LEVELS).toHaveLength(10);
    expect(levelOf(0)).toBe(LEVELS[0]);
    expect(levelOf(99)).toBe(LEVELS[9]);
  });

  it("keeps the squares of the radar and the big shell inside the sea", () => {
    expect(blockAt(9, 3, 8)).toBe(0);
    expect(blockAt(0, 3, 8)).toBe(0);
    expect(blockAt(63, 3, 8)).toBe(45);
    expect(blockAt(63, 2, 8)).toBe(54);
    expect(blockAt(20, 1, 8)).toBe(20);
    expect(blockCells(54, 2, 8)).toEqual([54, 55, 62, 63]);
  });
});
