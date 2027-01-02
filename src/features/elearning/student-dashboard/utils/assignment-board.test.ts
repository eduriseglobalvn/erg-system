import { describe, expect, it } from "vitest";

import {
  beforeDueLabel, dueChip, dueClock, groupSummary, groupTodo, overdueAgo, overviewWork, percentBand, pickFocus, pickResume, resultsHeldLabel, scoreBand, submittedStats, todoHeadline,
} from "@/features/elearning/student-dashboard/utils/assignment-board";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";

// Thursday 12/11/2026 16:00 local.
const NOW = new Date(2026, 10, 12, 16, 0).getTime();
const at = (day: number, h: number, m = 0) => new Date(2026, 10, day, h, m).toISOString();
const make = (id: string, extra: Partial<StudentDashboardAssignment> = {}): StudentDashboardAssignment => ({
  id, title: id, status: "not_started", statusLabel: "", progressRate: null, answeredCount: null, totalQuestions: null, score: null, maxScore: null, dueLabel: "", attempts: [], ...extra,
});

describe("assignment board", () => {
  const todo = [
    make("a", { dueAt: at(12, 20), xpReward: 50, status: "in_progress", answeredCount: 12, totalQuestions: 20 }),
    make("b", { dueAt: at(12, 20), xpReward: 40 }),
    make("c", { dueAt: at(13, 21), xpReward: 30 }),
    make("d", { dueAt: at(16, 21), xpReward: 25 }),
    make("e", { dueAt: at(30, 21), xpReward: 10 }),
    make("f", { xpReward: 5 }),
  ];

  it("highlights a test before practice, unless it cannot be started yet", () => {
    const test = make("t", { dueAt: at(20, 20), kind: "TEST", quizId: "q" });
    expect(pickFocus([...todo, test], NOW)?.id).toBe("t");
    expect(pickFocus([...todo, test, make("t2", { dueAt: at(25, 20), kind: "TEST", quizId: "q2", status: "in_progress" })], NOW)?.id).toBe("t2");
    expect(pickFocus([...todo, { ...test, startAt: at(19, 7) }], NOW)?.id).toBe("a");
    const overview = overviewWork([...todo, test, make("t3", { dueAt: at(28, 20), kind: "TEST", quizId: "q3" }), make("late", { status: "overdue" })], NOW);
    expect([overview.focus?.id, overview.rest[0]?.id, overview.owed.some((a) => a.id === "late")]).toEqual(["t", "t3", false]);
  });

  it("groups by priority: test, newly given, due within 48h, rest", () => {
    const mixed = [
      ...todo,
      make("t", { dueAt: at(20, 20), kind: "TEST" }),
      make("n", { dueAt: at(25, 20), assignedAt: at(11, 9) }),
      make("old", { dueAt: at(25, 20), assignedAt: at(1, 9) }),
      make("late", { dueAt: at(11, 9) }),
      make("x", { dueAt: at(11, 9), kind: "TEST", status: "submitted" }),
    ];
    const groups = groupTodo(mixed, NOW);
    expect(groups.map((g) => [g.key, g.items.map((a) => a.id)])).toEqual([
      ["test", ["t"]], ["new", ["n"]], ["soon", ["late", "a", "b", "c"]], ["rest", ["d", "old", "e", "f"]], ["redo", ["x"]],
    ]);
    expect(groupSummary(groups[2])).toBe("4 bài · +120 XP");
    expect(groupSummary({ items: [todo[1]], xp: 40 })).toBe("+40 XP");
  });

  it("writes the page headline and picks the resume card", () => {
    expect(groupTodo([{ ...todo[0], status: "submitted" }, todo[1]], NOW).map((g) => g.key)).toEqual(["soon", "redo"]);
    expect(groupSummary({ items: [todo[0], todo[1]], xp: 0 })).toBe("2 bài");
    expect(todoHeadline([...todo.slice(0, 4), { ...todo[0], id: "redo", status: "submitted" }], NOW)).toBe("Thứ Năm, 12/11 · 4 bài cần làm · làm xong nhận tới +145 XP");
    expect(todoHeadline(todo.slice(0, 4), NOW)).toBe("Thứ Năm, 12/11 · 4 bài cần làm · làm xong nhận tới +145 XP");
    expect(pickResume(todo)?.id).toBe("a");
    expect(pickResume([todo[1]])).toBeUndefined();
  });

  it("formats due chips and clocks", () => {
    expect(dueChip(todo[0], NOW)).toEqual({ text: "Còn 4 giờ", tone: "warn" });
    expect(dueChip(todo[2], NOW)).toEqual({ text: "Còn 1 ngày", tone: "muted" });
    expect(dueChip(todo[3], NOW)).toEqual({ text: "Còn 4 ngày", tone: "muted" });
    expect(dueClock(todo[0], NOW)).toBe("20:00 hôm nay");
    expect(dueClock(todo[2], NOW)).toBe("21:00 ngày mai");
    expect(dueClock(todo[3], NOW)).toBe("Thứ Hai 16/11");
  });

  it("bands scores: >=8 ok, 5-8 primary, <5 error", () => {
    expect(scoreBand(95, 100)).toBe("ok");
    expect(scoreBand(80, 100)).toBe("ok");
    expect(scoreBand(72.5, 100)).toBe("primary");
    expect(scoreBand(5, 10)).toBe("primary");
    expect(scoreBand(45, 100)).toBe("error");
    expect([95, 73, 45].map(percentBand)).toEqual(["ok", "primary", "warning"]);
  });

  it("formats before-due and overdue spans", () => {
    expect(beforeDueLabel({ onTime: true, minutesBeforeDue: 5760 })).toEqual({ late: false, text: "Trước hạn 4 ngày" });
    expect(beforeDueLabel({ onTime: true, minutesBeforeDue: 60 })?.text).toBe("Trước hạn 1 giờ");
    expect(beforeDueLabel({ onTime: true, minutesBeforeDue: 20 })?.text).toBe("Trước hạn 20 phút");
    expect(beforeDueLabel({ onTime: false, minutesBeforeDue: -30 })).toEqual({ late: true, text: "Trễ 30 phút" });
    expect(beforeDueLabel({ onTime: null, minutesBeforeDue: null })).toBeNull();
    expect(overdueAgo(make("x", { dueAt: at(10, 21) }), NOW)).toBe("Quá 1 ngày");
    expect(overdueAgo(make("x", { dueAt: at(7, 8) }), NOW)).toBe("Quá 5 ngày");
  });

  it("summarises submitted work and hides what the server did not send", () => {
    const rows = [
      make("s1", { score: 95, maxScore: 100, correctCount: 19, totalQuestions: 20, onTime: true }),
      make("s2", { score: 45, maxScore: 100, correctCount: 9, totalQuestions: 20, onTime: true }),
    ];
    const stats = submittedStats(rows);
    expect(stats).toMatchObject({ averageTen: "7", count: 2, correct: { right: 28, total: 40 }, onTime: { done: 2, total: 2 } });
    expect(stats.best?.id).toBe("s1");
    const hidden = submittedStats([make("s3", { score: 8, maxScore: 10 })]);
    expect(hidden.correct).toBeNull();
    expect(hidden.onTime).toBeNull();
  });
});

describe("held test results", () => {
  it("names when results open instead of a score, and does not count the test", () => {
    const held = make("t", { kind: "TEST", status: "submitted", resultsAvailableAt: "2026-12-20T07:30:00Z" });
    expect(resultsHeldLabel(held)).toBe("Kết quả có sau 14:30 20/12/2026");
    expect(submittedStats([held]).count).toBe(0);
    expect(resultsHeldLabel(make("s", { score: 8, maxScore: 10, resultsAvailableAt: "2026-12-20T07:30:00Z" }))).toBe("");
  });
});
