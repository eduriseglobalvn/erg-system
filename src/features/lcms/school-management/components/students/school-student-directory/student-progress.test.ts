import { expect, it } from "vitest";

import type { ScoreBoardAttempt } from "@/features/lms/api/lms-class-score-board-api";

import { studentProgress } from "./student-progress";

it("counts works once however often they were retried and keeps the last ten scores in order", () => {
  const attempts = Array.from({ length: 12 }, (_, i) => ({ assignmentId: `a${i % 4}`, id: `t${i}`, percent: 50 + i, studentId: "an", submittedAt: `2026-12-${String(12 - i).padStart(2, "0")}T08:00:00Z` })) as ScoreBoardAttempt[];
  const others = [{ assignmentId: "a9", id: "x", percent: 10, studentId: "binh", submittedAt: "2026-12-20T08:00:00Z" }, { assignmentId: "a8", id: "y", percent: null, studentId: "an", submittedAt: null }] as ScoreBoardAttempt[];
  const progress = studentProgress({ attempts: [...attempts, ...others] }, "an");
  expect(progress.works).toBe(4);
  expect(progress.lastAt).toBe("2026-12-12T08:00:00Z");
  expect(progress.recent.map((item) => item.score)).toEqual([590, 580, 570, 560, 550, 540, 530, 520, 510, 500]);
});
