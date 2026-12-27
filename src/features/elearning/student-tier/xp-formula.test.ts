import { describe, expect, it } from "vitest";

import type { RankLpChange } from "@/features/elearning/student-tier/api/student-tier-api";
import { xpFormula } from "@/features/elearning/student-tier/xp-formula";

const row = (reasons: Array<[string, number]>, rest: Partial<RankLpChange> = {}): RankLpChange => ({
  id: "c", delta: reasons.reduce((sum, [, delta]) => sum + delta, 0), reasons: reasons.map(([reason, delta]) => ({ reason, delta })), assignmentId: "a", assignmentTitle: "Bài", at: "2026-12-18T03:00:00Z",
  lpAfter: 0, tierKey: "bac", division: 3, kind: "SUBMIT", run: 1, correctCount: 8, questionCount: 10, retryPct: 100, tierPct: 100, ...rest,
});

describe("xpFormula", () => {
  it("walks through a retry: parts, its share, then the tier", () => {
    expect(xpFormula(row([["ACCURACY", 80], ["ON_TIME", 20], ["REDO", -20], ["TIER_BONUS", 28]], { kind: "REDO", run: 2, retryPct: 80, tierPct: 135 })))
      .toBe("Đúng 8/10: 80 + đúng hạn 20 = 100 → lần 2 ×80% = 80 → bậc Bạc ×1,35 = 108 XP");
  });
  it("takes a penalty after the tier, unmultiplied", () => {
    expect(xpFormula(row([["ACCURACY", 80], ["LATE", -40], ["TIER_BONUS", 28]], { tierPct: 135 }))).toBe("Đúng 8/10: 80 → bậc Bạc ×1,35 = 108 → nộp trễ −40 = 68 XP");
  });
  it("says when the points, not the right answers, set the XP", () => {
    expect(xpFormula(row([["ACCURACY", 85]]))).toBe("Đúng 8/10 (tính theo điểm): 85 XP");
  });
  it("shows the self-practice day limit", () => {
    expect(xpFormula(row([["PRACTICE", 96], ["DAILY_CAP", -46]], { kind: "PRACTICE" }))).toBe("Tự ôn đúng 8/10: 96 → chạm mức tối đa mỗi ngày = 50 XP");
  });
  it("from 22/12/2026 shows the gap to the best try, never the retry share or the tier multiplier", () => {
    const v3 = { at: "2026-12-22T03:00:00Z", tierPct: 135, retryPct: 80 };
    expect(xpFormula(row([["ACCURACY", 20]], { ...v3, kind: "REDO", run: 2 }))).toBe("Đúng 8/10: 20 (phần chênh lệch so với lần tốt nhất) XP");
    const v4 = { ...v3, at: "2026-12-23T03:00:00Z" };
    expect(xpFormula(row([["ACCURACY", 90], ["BONUS_90", 100], ["ON_TIME", 20]], { ...v4, correctCount: 9 }))).toBe("Đúng 9/10: 90 (phần chênh lệch so với lần tốt nhất) + thưởng đạt từ 90% 100 + đúng hạn 20 = 210 XP");
    expect(xpFormula(row([["PRACTICE_REST", 200]], { ...v4, kind: "PRACTICE", correctCount: 10 }))).toBe("Tự ôn đúng 10/10: 200 (phần hôm trước chưa cộng do chạm mức tối đa mỗi ngày) XP");
    expect(xpFormula(row([["PRACTICE", 40], ["PRACTICE_FULL", 100]], { ...v4, at: "2026-12-28T03:00:00Z", kind: "PRACTICE", correctCount: 10 }))).toBe("Tự ôn đúng 10/10: 40 (phần chênh lệch so với lần tốt nhất) + thưởng 100% đầu tiên trong tuần 100 = 140 XP");
    expect(xpFormula(row([["ACCURACY", 250], ["ON_TIME", 20]], { ...v3, correctCount: 10 }))).toBe("Đúng 10/10: 250 (phần chênh lệch so với lần tốt nhất, đạt 100% được cộng full một lần) + đúng hạn 20 = 270 XP");
  });
  it("says why a hand-in earned nothing", () => {
    expect(xpFormula(row([["ACCURACY", 0], ["LOW_ACCURACY", 0]], { correctCount: 4 }))).toBe("Đúng 4/10: sai quá nửa số câu nên được 0 XP");
    expect(xpFormula(row([["ACCURACY", 0], ["LATE", -40], ["LOW_ACCURACY", 0]], { correctCount: 4 }))).toBe("Đúng 4/10: sai quá nửa số câu nên được 0 XP → nộp trễ −40 = −40 XP");
    expect(xpFormula(row([["NOT_BETTER", 0]], { kind: "REDO", run: 3 }))).toBe("Đúng 8/10: không cao hơn lần tốt nhất nên không cộng XP");
  });
  it("reads rows written before the answers were kept, and skips rows that are not a hand-in", () => {
    expect(xpFormula(row([["ACCURACY", 40], ["ON_TIME", 10], ["REDO", -5]], { run: null, retryPct: null, tierPct: null, questionCount: null }))).toBe("Làm đúng: 40 + đúng hạn 10 = 50 → làm lại ×90% = 45 XP");
    expect(xpFormula(row([["MISSED", -100]]))).toBeNull();
  });
});
