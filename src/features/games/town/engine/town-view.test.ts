import { describe, expect, it } from "vitest";

import { frameBoard, houseSpot, pieceSpot, project, stepsBetween, tileSpot } from "@/features/games/town/engine/town-view";

describe("the board on the screen", () => {
  it("stays whole and clear of the panels on every screen", () => {
    for (const [width, height, insets] of [
      [1366, 768, { left: 290, top: 48, right: 8, bottom: 8 }],
      [667, 375, { left: 0, top: 48, right: 0, bottom: 4 }],
      [375, 667, { left: 0, top: 120, right: 0, bottom: 130 }],
    ] as const) {
      const frame = frameBoard(width, height, insets);
      for (const corner of [0, 10, 20, 30]) {
        const { x, y } = project(tileSpot(corner), frame);
        expect(x).toBeGreaterThan(insets.left);
        expect(x).toBeLessThan(width - insets.right);
        expect(y).toBeGreaterThan(insets.top);
        expect(y).toBeLessThan(height - insets.bottom);
      }
    }
  });

  it("matches the photo: where the corners of the ring are on the render", () => {
    // Read off board-garden.webp, as parts of its width and height.
    const photo = { scale: 960 / 0.9, x0: 480, y0: 300 };
    const gate = project(tileSpot(0), photo);
    expect(Math.abs(gate.x - 729)).toBeLessThan(8);
    expect(Math.abs(gate.y - 472)).toBeLessThan(8);
    const express = project(tileSpot(20), photo);
    expect(Math.abs(express.x - 288)).toBeLessThan(8);
    expect(Math.abs(express.y - 135)).toBeLessThan(8);
  });

  it("puts houses on the yard side and pieces of one square beside each other", () => {
    expect(houseSpot(3).z).toBeLessThan(tileSpot(3).z);
    expect(houseSpot(13).x).toBeGreaterThan(tileSpot(13).x);
    expect(houseSpot(23).z).toBeGreaterThan(tileSpot(23).z);
    expect(houseSpot(33).x).toBeLessThan(tileSpot(33).x);
    const four = [0, 1, 2, 3].map((index) => pieceSpot(5, index, 4));
    expect(new Set(four.map(({ x, z }) => `${x},${z}`)).size).toBe(4);
  });

  it("walks forwards past the gate and flies what is too far to walk", () => {
    expect(stepsBetween(38, 2)).toEqual([39, 0, 1, 2]);
    expect(stepsBetween(30, 10)).toEqual([]);
    expect(stepsBetween(7, 7)).toEqual([]);
  });
});
