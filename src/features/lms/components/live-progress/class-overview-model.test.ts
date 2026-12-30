import { describe, expect, it } from "vitest";

import {
  averageScoreLabel,
  feedEvents,
  handedInByScore,
  scoreTone,
  scoreOnScale,
  wrongStreak,
} from "@/features/lms/components/live-progress/class-overview-model";
import type { StudentProgressRow } from "@/features/lms/components/live-progress/progress-row";

const row = (over: Partial<StudentProgressRow>): StudentProgressRow => ({
  className: "6A1", id: "s1", name: "An", progress: 0, score: null, status: "inprogress", timestamp: "—", ...over,
});

describe("class overview model", () => {
  it("counts the wrong streak back from the last answer", () => {
    expect(wrongStreak("ccwww---")).toBe(3);
    expect(wrongStreak("cwwc")).toBe(0);
    expect(wrongStreak(undefined)).toBe(0);
  });

  it("colours tiles at 50% and 80%", () => {
    expect([0.49, 0.5, 0.79, 0.8, null].map(scoreTone)).toEqual(["error", "warning", "warning", "success", null]);
  });

  it("lists hand-ins lowest score first and averages on the shared scale", () => {
    const rows = [
      row({ id: "a", name: "A", status: "completed", score: 900, scoreMax: 1000 }),
      row({ id: "b", name: "B", status: "completed", score: 300, scoreMax: 1000 }),
      row({ id: "c", name: "C", status: "inprogress" }),
    ];
    expect(handedInByScore(rows).map((r) => r.id)).toEqual(["b", "a"]);
    expect(averageScoreLabel(rows)).toBe("600/1000");
  });

  it("keeps the half point of a small scale", () => {
    expect(scoreOnScale({ score: 9.5, scoreMax: 10 })).toBe("9,5/10");
    expect(scoreOnScale({ score: 812.4, scoreMax: 1000 })).toBe("812/1000");
    expect(scoreOnScale({ score: 85 })).toBe("85/100");
  });

  it("turns row changes into feed lines", () => {
    const before = new Map([
      ["s1", row({ marks: "c--" })],
      ["s2", row({ id: "s2", name: "Bình" })],
    ]);
    const events = feedEvents(before, [
      row({ marks: "cw-" }),
      row({ id: "s2", name: "Bình", status: "completed", score: 8, scoreMax: 10 }),
    ], 1);
    expect(events.map((event) => `${event.name} ${event.text}`)).toEqual(["An trả lời câu 2 · sai", "Bình nộp bài · 8/10"]);
  });
});
