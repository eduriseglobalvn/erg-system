import { describe, expect, it } from "vitest";

import { letterGradeFromPercent, letterGradeFromScore } from "@/domain/quiz/letter-grade";

describe("letterGradeFromPercent", () => {
  it.each([
    [100, "A"],
    [90, "A"],
    [89.9, "B"],
    [75, "B"],
    [74.9, "C"],
    [50, "C"],
    [49.9, "D"],
    [0, "D"],
  ])("%s -> %s", (percent, letter) => expect(letterGradeFromPercent(percent)).toBe(letter));

  it("returns null without a percent", () => {
    expect(letterGradeFromPercent(null)).toBeNull();
    expect(letterGradeFromPercent(undefined)).toBeNull();
  });

  it("scales raw scores", () => {
    expect(letterGradeFromScore(900, 1000)).toBe("A");
    expect(letterGradeFromScore(80, null)).toBe("B");
    expect(letterGradeFromScore(null, 100)).toBeNull();
  });
});
