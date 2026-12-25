import { describe, expect, it } from "vitest";

import { roamMs, roamTarget } from "./use-pet-roam";

describe("pet roam", () => {
  const view = { width: 1000, height: 800 };
  const size = { width: 96, height: 122 };

  it("runs a good way sideways on about the same line, inside the lower half of the window", () => {
    for (const from of [{ x: 8, y: 654 }, { x: 450, y: 500 }, { x: 896, y: 400 }]) {
      for (const pick of [0, 0.25, 0.5, 0.75, 0.999]) {
        const to = roamTarget(() => pick, from, view, size, 24);
        const across = Math.abs(to.x - from.x);
        expect(across).toBeGreaterThanOrEqual(266);
        expect(Math.abs(to.y - from.y)).toBeLessThanOrEqual(across * 0.15 + 1);
        expect(to.x).toBeGreaterThanOrEqual(8);
        expect(to.x).toBeLessThanOrEqual(896);
        expect(to.y).toBeGreaterThanOrEqual(400);
        expect(to.y).toBeLessThanOrEqual(654);
      }
    }
  });

  it("comes down from the headings, and still gets a point in a window shorter than itself", () => {
    expect(roamTarget(() => 0.5, { x: 450, y: 20 }, view, size, 24).y).toBe(400);
    expect(roamTarget(() => 1, { x: 8, y: 8 }, { width: 90, height: 100 }, size, 24)).toEqual({ x: 8, y: 8 });
  });

  it("runs at a speed that fits its size, never shorter than a hop or longer than a few seconds", () => {
    expect(roamMs({ x: 0, y: 0 }, { x: 440, y: 0 }, 200)).toBe(1000);
    expect(roamMs({ x: 0, y: 0 }, { x: 10, y: 0 }, 200)).toBe(400);
    expect(roamMs({ x: 0, y: 0 }, { x: 5000, y: 0 }, 200)).toBe(4000);
  });
});
