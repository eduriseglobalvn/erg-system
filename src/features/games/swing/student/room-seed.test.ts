import { describe, expect, it } from "vitest";
import { firstSwing, seedFromRoom, toProgress } from "./room-seed";

describe("seedFromRoom", () => {
  it("is stable, differs between rooms and stays a positive int below 2^31", () => {
    const a = seedFromRoom("abc");
    expect(seedFromRoom("abc")).toBe(a);
    expect(seedFromRoom("abd")).not.toBe(a);
    expect(Number.isInteger(a)).toBe(true);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(2 ** 31);
  });
});

describe("toProgress", () => {
  it("reports height as value and hearts as lives", () => {
    expect(toProgress({ meters: 12.6, hearts: 2, phase: "climb" })).toEqual({
      value: 12.6,
      stage: 0,
      lives: 2,
      activity: "climb",
    });
  });
});

describe("firstSwing", () => {
  it("resumes from the player's last reported height and hearts", () => {
    expect(firstSwing({ value: 30, lives: 1 })).toEqual({ meters: 30, hearts: 1 });
  });

  it("starts fresh when nothing was reported yet", () => {
    expect(firstSwing({ value: 0, lives: 0 })).toBeUndefined();
    expect(firstSwing(null)).toBeUndefined();
  });

  it("keeps the default hearts when lives were not reported", () => {
    expect(firstSwing({ value: 8, lives: 0 })?.hearts).toBeGreaterThan(0);
  });
});
