import { describe, expect, it } from "vitest";

import { noelPhase, noelTime } from "./noel-season";

const at = (month: number, day: number) => new Date(2026, month - 1, day, 0, 30);

describe("noelPhase", () => {
  it("counts down 22-24/12, greets 25-26/12 and is off otherwise", () => {
    expect([21, 22, 24, 25, 26, 27].map((day) => noelPhase(at(12, day)))).toEqual([null, "countdown", "countdown", "day", "day", null]);
    expect(noelPhase(at(11, 25))).toBeNull();
  });

  it("lets ?noel= force a phase for testing and ignores junk", () => {
    expect(noelPhase(at(6, 1), "countdown")).toBe("countdown");
    expect(noelPhase(at(12, 23), "off")).toBeNull();
    expect(noelPhase(at(6, 1), "1")).toBeNull();
  });
});

describe("noelTime", () => {
  it("is day from 06:00 to 17:59 and lets ?noelTime= force it", () => {
    const hour = (h: number, m = 0) => new Date(2026, 11, 22, h, m);
    expect([hour(5, 59), hour(6), hour(17, 59), hour(18)].map((date) => noelTime(date))).toEqual(["evening", "day", "day", "evening"]);
    expect(noelTime(hour(12), "evening")).toBe("evening");
    expect(noelTime(hour(23), "noon")).toBe("evening");
    // Override, then the student's pick, then the clock; unknown values are ignored.
    expect(noelTime(hour(12), null, "evening")).toBe("evening");
    expect(noelTime(hour(12), "day", "evening")).toBe("day");
    expect(noelTime(hour(23), null, "auto")).toBe("evening");
  });
});
