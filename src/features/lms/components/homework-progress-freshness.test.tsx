import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AssignmentRun } from "@/domain/school/classroom-types";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { loadLmsAssignmentProgressRoster } from "@/features/lms/api/lms-assignment-progress-api";
import { HomeworkProgressPage } from "@/features/lms/components/homework-progress-page";

const reportRefetch = vi.fn();

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));
vi.mock("@/features/reporting/components/assignment-progress-export-control", () => ({ AssignmentProgressExportControl: () => null }));
vi.mock("@/features/lms/api/lms-assignment-progress-api", () => ({
  loadLmsAssignmentProgressRoster: vi.fn(async () => ({
    assignment: { resources: [] },
    attempts: { items: [] },
    recipients: { items: [], totalItems: 0 },
    summary: { needsReviewCount: 0 },
  })),
}));
vi.mock("@/lib/realtime/use-realtime-topic", () => ({ useRealtimeTopic: () => ({ send: vi.fn(), status: "open" }) }));
vi.mock("@/features/quiz-reports", () => ({
  useAssignmentReportQuery: () => ({ data: undefined, dataUpdatedAt: 0, isFetching: false, isLoading: false, refetch: reportRefetch }),
  useQuizQuestionAnalyticsQuery: () => ({ data: undefined }),
}));

const run = { id: "a1", title: "Phương trình bậc nhất", dueLabel: "Hạn hôm nay" } as AssignmentRun;

function renderPage(phone: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: phone, media: query, onchange: null, addListener: vi.fn(), removeListener: vi.fn(),
      addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    })),
  });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <HomeworkProgressPage onBack={vi.fn()} runs={[run]} students={[]} />
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.mocked(loadLmsAssignmentProgressRoster).mockClear();
  reportRefetch.mockClear();
});

describe("HomeworkProgressPage freshness (desktop)", () => {
  it("says the figures are live with their age, opens on Cả lớp and shows no reload button", async () => {
    renderPage(false);

    expect(await screen.findByText(/^Trực tiếp · vừa cập nhật \d+ giây trước$/)).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Cả lớp", selected: true })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Làm mới" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Thử lại" })).toBeNull();
  });
});

describe("HomeworkProgressPage freshness (phone)", () => {
  it("shows when the progress was loaded and reloads it on Làm mới", async () => {
    const before = Date.now();
    renderPage(true);

    const label = await screen.findByText(/^Cập nhật lúc /);
    expect([formatDateTimeVi(before), formatDateTimeVi(Date.now())]).toContain(label.textContent?.replace("Cập nhật lúc ", ""));
    expect(loadLmsAssignmentProgressRoster).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Làm mới" }));

    await waitFor(() => expect(loadLmsAssignmentProgressRoster).toHaveBeenCalledTimes(2));
    expect(reportRefetch).toHaveBeenCalledTimes(1);
  });
});
