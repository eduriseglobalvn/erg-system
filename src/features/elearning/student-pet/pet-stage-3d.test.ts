import { describe, expect, it } from "vitest";

import { petFrameDue } from "./pet-stage-3d";

/** Drawings in one second on a display, with timestamps as browsers round them. */
function drawings(hz: number, saving: boolean) {
  let last = 0;
  let count = 0;
  for (let i = 1; i <= hz; i++) {
    const now = Math.round((i * 10_000) / hz) / 10;
    if (!petFrameDue(now - last, saving)) continue;
    last = now;
    count++;
  }
  return count;
}

describe("PET drawing pace", () => {
  it("draws on every frame of a 60 Hz screen and at most about 75 times a second on faster ones", () => {
    expect(drawings(60, false)).toBe(60);
    expect(drawings(120, false)).toBe(60);
    expect(drawings(144, false)).toBe(72);
  });

  it("draws on every second frame, not every third, where it saves work", () => {
    expect(drawings(60, true)).toBe(30);
    expect(drawings(120, true)).toBe(30);
  });
});
