import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";

import type { AssignmentRun } from "@/domain/school/classroom-types";
import { HomeworkProgressPage } from "@/features/lms/components/homework-progress-page";

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));
vi.mock("@/features/reporting/components/assignment-progress-export-control", () => ({ AssignmentProgressExportControl: () => null }));
vi.mock("@/features/lms/api/lms-assignment-progress-api", () => ({
  loadLmsAssignmentProgressRoster: vi.fn(async () => ({
    assignment: { resources: [], dueAt: "2027-12-15T16:59:00.000Z", maxDurationMinutes: 45 },
    attempts: { items: [] },
    recipients: { items: [], totalItems: 0 },
    summary: { needsReviewCount: 0, submittedCount: 1 },
  })),
}));
vi.mock("@/lib/realtime/use-realtime-topic", () => ({ useRealtimeTopic: () => ({ send: vi.fn(), status: "open" }) }));
vi.mock("@/features/quiz-reports", () => ({
  useAssignmentReportQuery: () => ({ data: undefined, dataUpdatedAt: 0, isFetching: false, isLoading: false, refetch: vi.fn() }),
  useQuizQuestionAnalyticsQuery: () => ({ data: undefined }),
}));

// #697: the dialog gets the minutes in force and knows a test already has hand-ins.
it("hands the change-time dialog the assignment's minutes and the hand-ins at risk", async () => {
  const run = { id: "a1", title: "Kiểm tra", kind: "testing", dueLabel: "Hạn 15/12" } as unknown as AssignmentRun;
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <HomeworkProgressPage onBack={vi.fn()} runs={[run]} students={[]} />
    </QueryClientProvider>,
  );

  await screen.findByText(/^Trực tiếp/);
  fireEvent.click(screen.getByRole("button", { name: "Đổi thời gian" }));

  expect((screen.getByRole("textbox", { name: "Thời gian làm bài" }) as HTMLInputElement).value).toBe("45");
  const due = screen.getByRole("group", { name: "Hạn nộp" }).parentElement!.querySelector("input")!;
  fireEvent.change(due, { target: { value: due.value.replace("15/12", "16/12") } });
  screen.getByText(/Đã có em nộp bài/);
  screen.getByText("Nhập 0: bỏ số phút riêng, làm theo thời gian của đề.");
});
