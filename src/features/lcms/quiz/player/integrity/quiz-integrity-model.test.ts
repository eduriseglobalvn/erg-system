import { describe, expect, it } from "vitest";

import { EMPTY_INTEGRITY_COUNTERS, buildIntegrityEvent, countFastAnswers, hasUniformIntervals } from "./quiz-integrity-model";

describe("countFastAnswers", () => {
  it("counts first-answer gaps under 1.5 s", () => {
    expect(countFastAnswers([0, 800, 1600, 9000, 9500])).toBe(3);
  });

  it("ignores a single answer and reading-speed gaps", () => {
    expect(countFastAnswers([])).toBe(0);
    expect(countFastAnswers([1000])).toBe(0);
    expect(countFastAnswers([0, 4000, 12_000])).toBe(0);
  });
});

describe("hasUniformIntervals", () => {
  it("flags an auto-clicker's steady rhythm over 5 clicks", () => {
    expect(hasUniformIntervals([0, 1000, 2001, 2999, 4000])).toBe(true);
  });

  it("does not flag human jitter", () => {
    expect(hasUniformIntervals([0, 1800, 2900, 6100, 7000])).toBe(false);
  });

  it("needs at least 5 clicks", () => {
    expect(hasUniformIntervals([0, 1000, 2000, 3000])).toBe(false);
  });

  it("ignores fast bursts such as double taps", () => {
    expect(hasUniformIntervals([0, 100, 200, 300, 400])).toBe(false);
  });

  it("only looks at the most recent clicks", () => {
    expect(hasUniformIntervals([0, 5000, 5200, 6200, 7200, 8200, 9200])).toBe(true);
  });
});

describe("buildIntegrityEvent", () => {
  it("puts the counters in result, the map the backend stores", () => {
    const event = buildIntegrityEvent({ ...EMPTY_INTEGRITY_COUNTERS, focusLostCount: 2 }, "evt-1", "2026-12-10T01:00:00.000Z");
    expect(event).toEqual({ id: "evt-1", type: "integrity_summary", createdAt: "2026-12-10T01:00:00.000Z", result: { ...EMPTY_INTEGRITY_COUNTERS, focusLostCount: 2 } });
  });
});
