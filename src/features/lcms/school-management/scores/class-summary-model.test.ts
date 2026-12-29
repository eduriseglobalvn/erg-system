import { expect, it } from "vitest";

import type { ScoreBoardAttempt } from "@/features/lms/api/lms-class-score-board-api";

import { classSummary } from "./class-summary-model";

const attempt = (studentId: string, topicId: string, percent: number, extra: Partial<ScoreBoardAttempt> = {}): ScoreBoardAttempt =>
  ({ assignmentId: `a-${topicId}`, assignmentKind: "training", id: `${studentId}-${topicId}-${percent}`, percent, studentId, submittedAt: "2026-12-01T08:00:00Z", topicId, topicName: topicId, ...extra });

it("sums a class up from the best practice score per topic", () => {
  const summary = classSummary({
    attempts: [attempt("an", "t1", 40), attempt("an", "t1", 90), attempt("an", "t2", 80), attempt("binh", "t1", 30), attempt("binh", "t2", 100, { assignmentKind: "testing" })],
    students: [{ id: "an" }, { id: "binh" }, { id: "chi" }],
    topics: [{ id: "t1", name: "Mạng" }, { id: "t2", name: "Bảng tính" }, { id: "t3", name: "Chưa học" }],
  });
  expect(summary.average).toBe(575); // An 850, Bình 300; Chi has no score
  expect([summary.good, summary.weak]).toEqual([1, 1]);
  expect(summary.topics).toEqual([{ average: 600, label: "CĐ 1", title: "Mạng" }, { average: 800, label: "CĐ 2", title: "Bảng tính" }]);
  expect(summary.missing).toBe(3); // Chi both topics, Bình one; the test does not fill a practice cell
  expect(summary.weakest?.title).toBe("Mạng");
  expect(summary.bins.map((bin) => bin.count)).toEqual([1, 0, 0, 0, 0, 1, 0]);
});
