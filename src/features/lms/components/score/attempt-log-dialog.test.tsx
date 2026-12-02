import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { buildTopicBoard, type ScoreBoardAttempt } from "@/features/lms/api/lms-class-score-board-api";

import { AttemptLogDialog } from "./attempt-log-dialog";

vi.mock("@/features/lms/api/lms-class-score-board-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/lms/api/lms-class-score-board-api")>()),
  loadAttemptLog: vi.fn(async (assignmentId: string, studentId: string) => ({
    assignmentId, studentId, kind: "training", attemptCount: 3,
    attempts: [
      { attemptId: "a1", number: 1, correctCount: 6, totalQuestions: 10 },
      { attemptId: "a2", number: 2, correctCount: 9, totalQuestions: 10 },
      { attemptId: "a3", number: 3, correctCount: 7, totalQuestions: 10 },
    ],
  })),
}));

const attempt = (id: string, score: number, submittedAt: string): ScoreBoardAttempt => ({
  id, studentId: "stu-1", assignmentId: "asg-1", quizId: "quiz-1", topicId: "t1", topicName: "Thuật toán",
  score, maxScore: 10, submittedAt, status: "submitted", durationSeconds: 300,
});

describe("AttemptLogDialog", () => {
  it("lists every hand-in, marks the best and the latest, and shows how many were right", async () => {
    const board = buildTopicBoard({ attempts: [
      attempt("a1", 6, "2026-11-03T08:00:00+07:00"),
      attempt("a2", 9, "2026-11-04T08:00:00+07:00"),
      attempt("a3", 7, "2026-11-05T08:00:00+07:00"),
    ] });
    const cell = board.cellOf("stu-1", "topic:t1")!;
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <AttemptLogDialog onClose={vi.fn()} target={{ cell, columnTitle: "Thuật toán", studentId: "stu-1", studentName: "An" }} />
      </QueryClientProvider>,
    );

    expect(screen.getByText("Thuật toán · Luyện tập")).toBeTruthy();
    const rows = within(screen.getByRole("table", { name: "Các lần làm" })).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(3);
    expect(await within(rows[1]!).findByText("9/10")).toBeTruthy();
    expect(within(rows[0]!).getByText("6/10")).toBeTruthy();
    expect(within(rows[1]!).getByText("Cao nhất · tính vào bảng điểm")).toBeTruthy();
    expect(within(rows[1]!).queryByText("Gần nhất")).toBeNull();
    expect(within(rows[2]!).getByText("Gần nhất")).toBeTruthy();
    expect(within(rows[2]!).getByText("7/10")).toBeTruthy();
    expect(within(rows[0]!).queryByText(/Cao nhất|Gần nhất/)).toBeNull();
    expect(within(rows[0]!).getByText("5 phút")).toBeTruthy();
  });
});
