import { describe, expect, it } from "vitest";

import { daysToHatch, petMood, signed, stageProgress, stageSpan, streakWeek } from "@/features/elearning/student-pet/pet-model";
import { newTrack, nextReaction } from "@/features/elearning/student-pet/quiz-pet-reactions";

const at = (h: number, m = 0) => new Date(2026, 11, 3, h, m);

describe("pet model", () => {
  it("picks sad before hungry before asleep", () => {
    expect(petMood({ sad: true, fullness: 10 }, at(12))).toBe("sad");
    expect(petMood({ sad: false, fullness: 29 }, at(23))).toBe("hungry");
    expect(petMood({ sad: false, fullness: 80 }, at(21, 30))).toBe("sleepy");
    expect(petMood({ sad: false, fullness: 80 }, at(5, 59))).toBe("sleepy");
    expect(petMood({ sad: false, fullness: 80 }, at(6))).toBe("happy");
  });

  it("counts days to hatch, stage progress and signed deltas", () => {
    expect([0, 7, 8, 9, 10, 25].map(daysToHatch)).toEqual([5, 2, 1, 1, 0, 0]);
    expect(stageSpan({ growth: 123, stageFrom: 100, nextStageAt: 200 })).toEqual({ done: 23, total: 100 });
    expect(stageSpan({ growth: 1300, stageFrom: 1200, nextStageAt: null })).toBeNull();
    expect(stageProgress({ growth: 120, stageFrom: 60, nextStageAt: 180 })).toBe(50);
    expect(stageProgress({ growth: 1300, stageFrom: 1200, nextStageAt: null })).toBe(100);
    expect([signed(20, "°"), signed(-10, "°"), signed(8, " lớn")]).toEqual(["+20°", "−10°", "+8 lớn"]);
  });

  it("lays out the last 7 local days ending today", () => {
    const week = streakWeek(["2026-12-01", "2026-12-03"], at(8));
    expect(week.map((d) => d.label)).toEqual(["T6", "T7", "CN", "T2", "T3", "T4", "T5"]);
    expect(week.filter((d) => d.done).map((d) => d.day)).toEqual(["2026-12-01", "2026-12-03"]);
    expect(week[6].today).toBe(true);
  });
});

describe("quiz pet reactions", () => {
  const step = (t: ReturnType<typeof newTrack>, questionId: string, correct: boolean | null, now = 0) =>
    nextReaction(t, { questionId, result: correct === null ? null : { questionId, correct }, remainingSeconds: null, hungry: false, now })?.kind ?? null;

  it("cheers runs, calms wrong streaks and speaks once per question", () => {
    const t = newTrack();
    expect([step(t, "a", null, 0), step(t, "a", true, 40_000), step(t, "a", true, 41_000)]).toEqual([null, 1, null]);
    expect(step(t, "b", true, 50_000)).toBe(5);
    expect(step(t, "c", true, 60_000)).toBe(2);
    expect([step(t, "d", false), step(t, "e", false), step(t, "f", false)]).toEqual([3, 3, 4]);
  });

  it("gives test-mode hints: slow, hungry, two minutes left", () => {
    const t = newTrack();
    expect(step(t, "a", null, 0)).toBeNull();
    expect(step(t, "a", null, 121_000)).toBe(6);
    expect(nextReaction(t, { questionId: "b", result: null, remainingSeconds: 300, hungry: true, now: 130_000 })?.kind).toBe(7);
    expect(nextReaction(t, { questionId: "c", result: null, remainingSeconds: 120, hungry: true, now: 131_000 })?.kind).toBe(8);
  });
});
