import { describe, expect, test } from "vitest";

import type { LmsAssignmentProgressWorkspace } from "@/features/lms/api/lms-assignment-progress-api";
import {
  dueLine,
  mapAssignmentProgressRows,
  mapAssignmentReportRows,
  progressCounts,
  withLiveProgress,
  resolveSelectedQuizVersionId,
  summarizeQuestionAnalytics,
} from "@/features/lms/components/homework-progress-page";
import { packageIndexOf } from "@/features/lms/components/live-progress/live-answer-review";
import type { AssignmentReport } from "@/features/quiz-reports";

describe("dueLine", () => {
  const now = Date.parse("2026-12-07T07:00:00Z");
  test("days, hours or overdue left before the due time", () => {
    expect(dueLine("2026-12-14T16:59:00Z", now)).toMatch(/^hạn nộp .+ · còn 8 ngày$/);
    expect(dueLine("2026-12-07T10:00:00Z", now)).toMatch(/· còn 3 giờ$/);
    expect(dueLine("2026-12-06T10:00:00Z", now)).toMatch(/· đã quá hạn$/);
    expect(dueLine(null, now)).toBe("");
  });
});

describe("mapAssignmentReportRows", () => {
  test("maps BE assignment report rows into the existing homework progress table shape", () => {
    const report: AssignmentReport = {
      assignmentId: "assignment-a",
      averagePercent: 80,
      inProgressCount: 1,
      needsReviewCount: 1,
      notStartedCount: 1,
      students: [
        {
          answeredCount: 10,
          passed: true,
          percentComplete: 100,
          score: 92.4,
          status: "submitted",
          studentName: "Learner Done",
          studentUserId: "student-done",
          submittedAt: "2026-07-09T09:00:00Z",
          totalQuestions: 10,
        },
        {
          answeredCount: 3,
          percentComplete: 30,
          score: null,
          status: "in_progress",
          studentName: "Learner Working",
          studentUserId: "student-working",
          totalQuestions: 10,
        },
        {
          answeredCount: 0,
          status: "not_started",
          studentName: "Learner New",
          studentUserId: "student-new",
          totalQuestions: 10,
        },
      ],
      submittedCount: 1,
      totalRecipients: 3,
    };

    const rows = mapAssignmentReportRows(report, { className: "IC3 A" } as never);

    expect(rows).toEqual([
      expect.objectContaining({
        className: "IC3 A",
        id: "student-done",
        name: "Learner Done",
        progress: 100,
        score: 92,
        status: "completed",
      }),
      expect.objectContaining({
        id: "student-working",
        progress: 30,
        score: null,
        status: "inprogress",
      }),
      expect.objectContaining({
        id: "student-new",
        progress: 0,
        status: "notstarted",
      }),
    ]);
  });
});

describe("quiz analytics helpers", () => {
  test("resolves pinned quiz version from selected run before workspace resources", () => {
    expect(
      resolveSelectedQuizVersionId(
        { id: "assignment-a", quizVersionId: "version-run" } as never,
        {
          assignment: {
            resources: [{ quizId: "quiz-a", quizVersionId: "version-workspace", orderIndex: 0 }],
          },
        } as never,
      ),
    ).toBe("version-run");
  });

  test("summarizes question analytics for the existing overview surface", () => {
    expect(
      summarizeQuestionAnalytics({
        quizVersionId: "version-a",
        questions: [
          {
            answeredCount: 10,
            averageAwardedPoints: 1,
            correctCount: 8,
            correctRate: 80,
            maxPoints: 1,
            partialCount: 1,
            questionKind: "single_choice",
            quizVersionQuestionId: "q1",
          },
          {
            answeredCount: 0,
            averageAwardedPoints: 0,
            correctCount: 0,
            correctRate: 20,
            maxPoints: 1,
            partialCount: 0,
            questionKind: "single_choice",
            quizVersionQuestionId: "q2",
          },
        ],
      }),
    ).toEqual({ averageCorrectRate: 80, questionCount: 2 });
  });
});

describe("live progress over the snapshot", () => {
  const now = Date.parse("2026-12-02T08:00:00Z");
  const base = { id: "s1", name: "A", className: "7A", progress: 50, score: null, status: "inprogress" as const, timestamp: "—" };

  test("a running attempt shows question, tally and presence", () => {
    const row = withLiveProgress(base, {
      s1: { studentId: "s1", status: "in_progress", answered: 3, total: 10, correct: 2, wrong: 1, index: 4, connected: true, hidden: true, lastActivityAt: new Date(now - 1000).toISOString() },
    }, now);
    expect(row).toMatchObject({ status: "inprogress", presence: "away", detail: "Câu 5/10 · 2 đúng · 1 sai", progress: 30 });
  });

  test("a hand-in turns the row Đã nộp and a live frame never downgrades one", () => {
    expect(withLiveProgress(base, { s1: { studentId: "s1", status: "submitted" } }, now).status).toBe("completed");
    const done = { ...base, status: "completed" as const };
    expect(withLiveProgress(done, { s1: { studentId: "s1", status: "in_progress", connected: true } }, now)).toBe(done);
  });

  test("the hand-in's anti-cheat counters reach the row, also when it was already Đã nộp", () => {
    const integrity = { pasteBlockedCount: 2, fastAnswerCount: 0 };
    expect(withLiveProgress(base, { s1: { studentId: "s1", status: "submitted", integrity } }, now).integrity).toEqual(integrity);
    const done = { ...base, status: "completed" as const };
    expect(withLiveProgress(done, { s1: { studentId: "s1", status: "submitted", integrity } }, now).integrity).toEqual(integrity);
  });

  test("per-question marks reach running and handed-in rows; the outlined question only while connected", () => {
    const running = withLiveProgress(base, {
      s1: { studentId: "s1", status: "in_progress", marks: "cw-", index: 2, connected: true, lastActivityAt: new Date(now - 1000).toISOString() },
    }, now);
    expect(running).toMatchObject({ marks: "cw-", current: 2 });
    const closed = withLiveProgress(base, {
      s1: { studentId: "s1", status: "in_progress", marks: "cw-", index: 2, connected: false, lastActivityAt: new Date(now - 1000).toISOString() },
    }, now);
    expect(closed.current).toBeUndefined();
    const done = { ...base, status: "completed" as const };
    expect(withLiveProgress(done, { s1: { studentId: "s1", status: "submitted", marks: "cc" } }, now)).toMatchObject({ status: "completed", marks: "cc" });
  });

  test("a shuffled quiz outlines the question by its package number, from the runtime question id", () => {
    const packageIndex = packageIndexOf({
      versions: [{ quizVersionId: "v1", questions: [{ number: 1, questionId: "qa" }, { number: 2, questionId: "qb" }, { number: 3, questionId: "qc" }] }],
    });
    // The student is on their 1st screen, which is package question 3.
    const live = { s1: { studentId: "s1", status: "in_progress", marks: "--w", index: 0, question: "qc", connected: true, lastActivityAt: new Date(now - 1000).toISOString() } };
    expect(withLiveProgress(base, live, now, packageIndex).current).toBe(2);
    // A question id the digest does not know outlines nothing rather than the wrong cell.
    expect(withLiveProgress(base, { s1: { ...live.s1, question: "zz" } }, now, packageIndex).current).toBeUndefined();
    // An old player without the id falls back to its index.
    expect(withLiveProgress(base, { s1: { ...live.s1, question: undefined } }, now, packageIndex).current).toBe(0);
  });

  test("Sĩ số is the recipient total; rows are counted once the whole roster is loaded", () => {
    const rows = [base, { ...base, id: "s2", status: "completed" as const }, { ...base, id: "s3", status: "notstarted" as const }];
    const workspace = (totalItems: number) => ({
      recipients: { totalItems },
      summary: { submittedCount: 30, inProgressCount: 5 },
    }) as unknown as LmsAssignmentProgressWorkspace;
    expect(progressCounts(rows, workspace(3), undefined, true)).toEqual({ total: 3, completed: 1, inProgress: 1, notStarted: 1 });
    expect(progressCounts(rows, workspace(45), undefined, true)).toEqual({ total: 45, completed: 30, inProgress: 5, notStarted: 10 });
  });
});

describe("mapAssignmentProgressRows", () => {
  test("an assignment given to two classes lists and counts only the chosen class (BUG-119)", () => {
    const workspace = {
      assignment: { academicClassId: "c9a9", resources: [] },
      recipients: { totalItems: 3, items: [
        { studentId: "s1", fullName: "A", academicClassId: "c9a8" },
        { studentId: "s2", fullName: "B", academicClassId: "c9a9" },
        { studentId: "s3", fullName: "C", academicClassId: "c9a9" },
      ] },
      attempts: { items: [] },
    } as unknown as LmsAssignmentProgressWorkspace;
    const rows = mapAssignmentProgressRows(workspace, { id: "c9a9", className: "9A9" } as never);
    expect(rows.map((row) => row.id)).toEqual(["s2", "s3"]);
    expect(progressCounts(rows, workspace, undefined, true, true).total).toBe(2);
    // A class no recipient carries keeps the whole roster.
    expect(mapAssignmentProgressRows(workspace, { id: "other", className: "X" } as never)).toHaveLength(3);
  });
  test("a handed-in student retaking shows the best hand-in, not the empty retake (BUG-017)", () => {
    const handedIn = { id: "a1", studentId: "s1", status: "submitted", submittedAt: "2026-12-09T07:35:39Z", score: 305.02, maxScore: 1000, percent: 30.5 };
    const retake = { id: "a2", studentId: "s1", status: "in_progress", startedAt: "2026-12-09T07:39:15Z", percent: 0 };
    const workspace = {
      assignment: { academicClassId: "9A6", resources: [] },
      recipients: { totalItems: 1, items: [{ studentId: "s1", fullName: "Học sinh A", latestAttempt: retake, bestAttempt: handedIn }] },
      attempts: { items: [] },
    } as unknown as LmsAssignmentProgressWorkspace;
    const [row] = mapAssignmentProgressRows(workspace);
    expect(row).toMatchObject({ status: "completed", progress: 31, score: 305, scoreMax: 1000 });
  });
});
