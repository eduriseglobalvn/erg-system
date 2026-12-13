import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";

import type { ClassActivity } from "@/features/lms/api/lms-class-activity-api";

import { ClassActivityView } from "./class-activity-board";

const activity: ClassActivity = {
  classId: "c1", from: "2026-10-14T00:00:00Z", to: "2026-12-13T00:00:00Z", truncated: true,
  students: [
    { id: "s1", studentCode: "HS01", fullName: "An", assignmentAttempts: 1, practiceAttempts: 1, seasonXp: 120, coins: 35, lastActiveAt: "2026-12-12T03:00:00Z" },
    { id: "s2", studentCode: "HS02", fullName: "Bình", assignmentAttempts: 1, practiceAttempts: 0, seasonXp: 40, coins: 5, lastActiveAt: null },
  ],
  rows: [
    { attemptId: "r1", studentId: "s1", kind: "PRACTICE", title: "Vòng lặp", part: 2, attemptNumber: 3, score: 8, maxScore: 10, percent: 80, durationSeconds: 300, xp: 12, coins: 4, submittedAt: "2026-12-12T03:00:00Z" },
    { attemptId: "r2", studentId: "s2", kind: "ASSIGNMENT", title: "Bài 1", part: null, attemptNumber: 2, score: 5, maxScore: 10, percent: 50, durationSeconds: 45, xp: null, coins: null, submittedAt: "2026-12-11T03:00:00Z" },
  ],
};

test("lists each hand-in with its retake number, kind, XP and coins, and narrows to one student on click", () => {
  render(<ClassActivityView activity={activity} />);
  const timeline = screen.getByRole("table", { name: "Lượt làm bài và tự ôn" });
  const practice = within(timeline).getByText("Vòng lặp – phần 2").closest("tr") as HTMLElement;
  expect(within(practice).getByText("Tự ôn")).toBeInTheDocument();
  expect(within(practice).getByText("Lần 3")).toBeInTheDocument();
  expect(within(practice).getByText("+12")).toBeInTheDocument();
  expect(within(practice).getByText("+4 xu")).toBeInTheDocument();
  const assignment = within(timeline).getByText("Bài 1").closest("tr") as HTMLElement;
  expect(within(assignment).getByText("Bài giao")).toBeInTheDocument();
  expect(within(assignment).getByText("Lần 2")).toBeInTheDocument();
  expect(screen.getByText(/quá nhiều lượt làm/)).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Bình" }));
  const narrowed = screen.getByRole("table", { name: "Lượt làm bài và tự ôn" });
  expect(within(narrowed).queryByText("Vòng lặp – phần 2")).toBeNull();
  expect(within(narrowed).getByText("Bài 1")).toBeInTheDocument();
});
