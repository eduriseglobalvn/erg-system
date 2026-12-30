import { describe, expect, it } from "vitest";

import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { scoreTrend } from "@/features/elearning/student-dashboard/utils/score-trend";

const make = (day: number, score: number | null, extra: Partial<StudentDashboardAssignment> = {}): StudentDashboardAssignment => ({
  id: `a${day}`, quizId: "q", title: `Bài ${day}`, status: "submitted", statusLabel: "x", progressRate: null, answeredCount: null, totalQuestions: null,
  score, maxScore: 10, dueLabel: "", attempts: [], submittedAt: new Date(2026, 11, day, 9, 0).toISOString(), ...extra,
});

describe("scoreTrend", () => {
  it("needs two scored hand-ins", () => {
    expect(scoreTrend([make(1, 8)])).toBeNull();
    expect(scoreTrend([make(1, 8), make(2, null)])).toBeNull();
  });

  it("orders by hand-in time and compares the 3 latest with the ones before", () => {
    const trend = scoreTrend([make(5, 9), make(1, 6), make(4, 9), make(2, 7), make(3, 8)])!;
    expect(trend.points.map((point) => point.ten)).toEqual([6, 7, 8, 9, 9]);
    expect(trend.points[0].day).toBe("01/12");
    expect(trend.direction).toBe("up");
    expect(trend.secondary).toBe("3 bài gần nhất trung bình 8,7 điểm, các bài trước đó 6,5.");
    expect(trend.averageLabel).toBe("7,8");
  });

  it("says down with a pointer to Tự ôn, and flat when the change is under 0,3", () => {
    expect(scoreTrend([make(1, 9), make(2, 6)])).toMatchObject({ direction: "down", secondary: "Bài gần nhất 6 điểm, các bài trước đó 9. Vào Tự ôn luyện lại chủ đề còn yếu nhé." });
    expect(scoreTrend([make(1, 8), make(2, 8.2)])).toMatchObject({ direction: "flat", primary: "Điểm của em đang giữ đều" });
  });

  it("does not call a small step down from a very good start a fall", () => {
    expect(scoreTrend([make(1, 9.8), make(2, 9.1)])).toMatchObject({ direction: "flat", primary: "Điểm của em vẫn ở mức tốt", secondary: "Bài gần nhất 9,1 điểm, các bài trước đó 9,8." });
  });

  it("uses the score that counts: the best hand-in of a practice", () => {
    const trend = scoreTrend([make(1, 5, { kind: "PRACTICE", bestScorePercent: 90 }), make(2, 7)])!;
    expect(trend.points[0].ten).toBe(9);
  });
});
