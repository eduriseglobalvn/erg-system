import { expect, test } from "vitest";

import { buildTopicBoard, isTestingAttempt, type ScoreBoardAttempt } from "@/features/lms/api/lms-class-score-board-api";

import { columnLabel, scoreSheetRows, sheetScore, termStart } from "./class-score-sheet-model";

const attempt = (id: string, over: Partial<ScoreBoardAttempt>): ScoreBoardAttempt => ({
  id, studentId: "stu-1", assignmentId: "asg-1", quizId: "quiz-1", topicId: "t2", topicName: "Thuật toán",
  score: 60, maxScore: 90, submittedAt: "2026-11-03T08:00:00+07:00", status: "submitted", ...over,
});

test("the term starts 01/09 or 16/01", () => {
  expect(termStart("2026-12-02")).toBe("2026-09-01");
  expect(termStart("2027-01-10")).toBe("2026-09-01");
  expect(termStart("2027-01-16")).toBe("2027-01-16");
  expect(termStart("2027-07-20")).toBe("2027-01-16");
});

test("every curriculum topic gets a numbered column in order, attempted or not", () => {
  const board = buildTopicBoard({
    topics: [{ id: "t1", name: "Làm quen" }, { id: "t2", name: "Thuật toán" }],
    attempts: [attempt("a", {}), attempt("mix", { topicId: null, topicName: null, quizId: "quiz-mix", quizTitle: "Ôn tập" })],
  });
  expect(board.columns.map(columnLabel)).toEqual(["Chủ đề 1", "Chủ đề 2", "Ôn tập"]);
  expect(board.columns[0]?.maxScore).toBeNull();
  expect(board.columns[1]?.maxScore).toBe(90);
});

test("the highest score compares quizzes of different maximums on one scale", () => {
  const board = buildTopicBoard({ attempts: [
    attempt("a", { score: 60, maxScore: 100, submittedAt: "2026-11-03T08:00:00+07:00" }),
    attempt("b", { score: 9, maxScore: 10, submittedAt: "2026-11-04T08:00:00+07:00" }),
  ] });
  const cell = board.cellOf("stu-1", "topic:t2");
  expect(cell?.best.id).toBe("b");
  expect(sheetScore(cell?.best)).toBe(900);
  expect(sheetScore(attempt("p", { percent: 66.6 }))).toBe(666);
  expect(sheetScore(undefined)).toBe("");
});

test("the spreadsheet carries info lines, two header rows and a row per student", () => {
  const board = buildTopicBoard({ topics: [{ id: "t2", name: "Thuật toán" }], attempts: [attempt("a", {})] });
  const rows = scoreSheetRows({
    info: ["Trường: A"],
    className: "6A1",
    students: [{ id: "stu-1", fullName: "=An" }],
    columns: board.columns,
    cellOf: board.cellOf,
    attendance: { columns: [{ date: "2026-11-04", periodNo: 2 }], marksOf: () => ["K"] },
    remarkOf: () => "Tiến bộ",
  });
  expect(rows[2]).toEqual(["STT", "Họ và tên", "Lớp", "04/11", "Chủ đề 1: Thuật toán", "", "Nhận xét"]);
  expect(rows[3]).toEqual(["", "", "", "T2", "Cao nhất", "Gần nhất", ""]);
  expect(rows[4]).toEqual([1, "'=An", "6A1", "K", 667, 667, "Tiến bộ"]);
});

test("the Kiểm tra sheet exports one score per column: the latest hand-in, even when old data holds several", () => {
  const testing = { assignmentKind: "testing", topicId: null, topicName: null, assignmentId: "asg-kt", assignmentTitle: "Kiểm tra 15 phút" };
  const board = buildTopicBoard({ attempts: [
    attempt("old-high", { ...testing, score: 90, maxScore: 100, submittedAt: "2026-11-03T08:00:00+07:00" }),
    attempt("old-mid", { ...testing, score: 70, maxScore: 100, submittedAt: "2026-11-04T08:00:00+07:00" }),
    attempt("newest", { ...testing, score: 50, maxScore: 100, submittedAt: "2026-11-05T08:00:00+07:00" }),
  ] });
  const rows = scoreSheetRows({ testing: true, info: [], className: "6A1", students: [{ id: "stu-1", fullName: "An" }], columns: board.columns, cellOf: board.cellOf, remarkOf: () => "" });
  expect(rows[1]).toEqual(["STT", "Họ và tên", "Lớp", "Kiểm tra 15 phút: Kiểm tra 15 phút", "Nhận xét"]);
  expect(rows[2]).toEqual(["", "", "", "Kiểm tra", ""]);
  expect(rows[3]).toEqual([1, "An", "6A1", 500, ""]);
});

test("a topic with both kinds keeps them apart: practice and test attempts never share a cell", () => {
  const attempts = [attempt("practice", { assignmentKind: "training", score: 90 }), attempt("exam", { assignmentKind: "testing", score: 45 })];
  const of = (testing: boolean) => buildTopicBoard({ attempts: attempts.filter((a) => isTestingAttempt(a) === testing) }).cellOf("stu-1", "topic:t2");
  expect(of(false)).toMatchObject({ attempts: 1, best: { id: "practice" } });
  expect(of(true)).toMatchObject({ attempts: 1, latest: { id: "exam" } });
});
