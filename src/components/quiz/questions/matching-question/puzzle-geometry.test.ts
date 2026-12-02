import { describe, expect, test } from "vitest";

import { PUZZLE, pathLeft, pathRight, pieceMaxWidthFor, pieceMinWidthFor, rowAtPoint, isStackedBoard } from "./puzzle-geometry";

describe("puzzle sizes", () => {
  test("apart pieces sit 48 px from each other and a piece is at most 480 px wide", () => {
    expect(PUZZLE.gap).toBe(48);
    expect(PUZZLE.maxWidth).toBe(480);
  });
});

describe("pieceMaxWidthFor", () => {
  test("keeps the 480 px cap on a wide web card", () => {
    expect(pieceMaxWidthFor(1200)).toBe(480);
  });

  test("a 1024px laptop card splits its width instead of hitting the cap", () => {
    expect(pieceMaxWidthFor(566)).toBe(250); // floor((566 - 48 - 18) / 2)
  });

  test("a phone splits what is left after the gap and the knob between two pieces", () => {
    expect(pieceMaxWidthFor(343)).toBe(138); // floor((343 - 48 - 18) / 2)
  });

  test("never goes below 120 px", () => {
    expect(pieceMaxWidthFor(200)).toBe(120);
  });

  test("past a 1200 px card the cap grows with the card (40%)", () => {
    expect(pieceMaxWidthFor(1600)).toBe(640);
    expect(pieceMaxWidthFor(2000)).toBe(800);
  });
});

describe("pieceMinWidthFor", () => {
  test("a side-by-side piece takes at least 28% of the board, never more than the widest", () => {
    expect(pieceMinWidthFor(900)).toBe(252);
    expect(pieceMinWidthFor(2000)).toBe(560);
    expect(pieceMinWidthFor(200)).toBe(56);
  });
});

describe("puzzle paths", () => {
  test("the left piece has its notch in the right edge", () => {
    expect(pathLeft(100, 54)).toContain("V22C93 22 96 17 90 17C84 17 81 21 81 27");
  });

  test("the right piece has its knob on the left edge", () => {
    expect(pathRight(100, 54)).toContain("V32C12 32 15 37 9 37C3 37 0 33 0 27");
  });

  test("both paths are closed", () => {
    for (const path of [pathLeft(100, 54), pathRight(100, 54)]) {
      expect(path.startsWith("M")).toBe(true);
      expect(path.endsWith("Z")).toBe(true);
    }
  });

  test("a wider piece keeps the notch 18 px deep", () => {
    expect(pathLeft(300, 54)).toContain(" 281 27");
  });
});

test("pieces of the same height share the knob centre, whatever their widths", () => {
  // A wrapped row stretches both pieces to h = 81, so c = 41 on both sides.
  expect(pathLeft(240, 81)).toContain("V36C233 36 236 31 230 31C224 31 221 35 221 41");
  expect(pathRight(130, 81)).toContain("V46C12 46 15 51 9 51C3 51 0 47 0 41");
});

describe("rowAtPoint", () => {
  const rows = [
    { id: "a", top: 0, bottom: 50 },
    { id: "b", top: 64, bottom: 114 },
  ];
  const grid = { left: 0, right: 400, top: 0, bottom: 114 };

  test("picks the row within 7 px of the pointer", () => {
    expect(rowAtPoint({ x: 100, y: 55 }, rows, grid)).toBe("a");
    expect(rowAtPoint({ x: 100, y: 60 }, rows, grid)).toBe("b");
  });

  test("returns null outside the grid", () => {
    expect(rowAtPoint({ x: 450, y: 20 }, rows, grid)).toBeNull();
    expect(rowAtPoint({ x: 100, y: 130 }, rows, grid)).toBeNull();
  });
});

describe("isStackedBoard", () => {
  test("a 343 px phone board stacks each pair, a tablet board keeps two columns, an unmeasured box does not stack", () => {
    expect(isStackedBoard(343)).toBe(true);
    expect(isStackedBoard(700)).toBe(false);
    expect(isStackedBoard(0)).toBe(false);
  });
});
