import { describe, expect, it } from "vitest";

import { handInsToHatch, petMood, signed, stageProgress } from "@/features/elearning/student-pet/pet-model";

const at = (h: number, m = 0) => new Date(2026, 11, 3, h, m);

describe("pet model", () => {
  it("picks sad before hungry before asleep", () => {
    expect(petMood({ sad: true, fullness: 10 }, at(12))).toBe("sad");
    expect(petMood({ sad: false, fullness: 29 }, at(23))).toBe("hungry");
    expect(petMood({ sad: false, fullness: 80 }, at(21, 30))).toBe("sleepy");
    expect(petMood({ sad: false, fullness: 80 }, at(5, 59))).toBe("sleepy");
    expect(petMood({ sad: false, fullness: 80 }, at(6))).toBe("happy");
  });

  it("counts hand-ins left, stage progress and signed deltas", () => {
    expect([0, 7, 28, 29, 30].map(handInsToHatch)).toEqual([15, 12, 1, 1, 0]);
    expect(stageProgress({ growth: 120, stageFrom: 60, nextStageAt: 180 })).toBe(50);
    expect(stageProgress({ growth: 1300, stageFrom: 1200, nextStageAt: null })).toBe(100);
    expect([signed(20, "°"), signed(-10, "°"), signed(8, " lớn")]).toEqual(["+20°", "−10°", "+8 lớn"]);
  });
});
