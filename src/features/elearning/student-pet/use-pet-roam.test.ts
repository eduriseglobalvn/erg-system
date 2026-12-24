import { describe, expect, it } from "vitest";

import { roamMs, roamTarget } from "./use-pet-roam";

describe("pet roam", () => {
  const view = { width: 1000, height: 800 };
  const size = { width: 96, height: 122 };

  it("keeps the target inside the lower half of the window and above the bottom gap", () => {
    expect(roamTarget(() => 0, view, size, 24)).toEqual({ x: 8, y: 400 });
    expect(roamTarget(() => 1, view, size, 24)).toEqual({ x: 896, y: 654 });
    // A window shorter than the PET: it still gets a point on screen.
    expect(roamTarget(() => 1, { width: 90, height: 100 }, size, 24)).toEqual({ x: 8, y: 8 });
  });

  it("runs at a steady speed, never shorter than a hop or longer than a few seconds", () => {
    expect(roamMs({ x: 0, y: 0 }, { x: 300, y: 0 })).toBe(2000);
    expect(roamMs({ x: 0, y: 0 }, { x: 10, y: 0 })).toBe(500);
    expect(roamMs({ x: 0, y: 0 }, { x: 5000, y: 0 })).toBe(4000);
  });
});
