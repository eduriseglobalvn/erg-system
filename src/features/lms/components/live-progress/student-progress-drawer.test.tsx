import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import { liveAnswersSignature } from "@/features/lms/api/lms-live-progress-api";
import { activityText, averageQuestionMs, deviceLabel, StudentProgressDrawer } from "@/features/lms/components/live-progress/student-progress-drawer";
import { reminderSummary } from "@/features/lms/components/live-progress/use-live-remind";

const apiRequest = vi.fn();
const loadAttemptLog = vi.fn();
vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  apiRequest: (...args: unknown[]) => apiRequest(...args),
}));
vi.mock("@/features/lms/api/lms-class-score-board-api", () => ({ loadAttemptLog: (...args: unknown[]) => loadAttemptLog(...args) }));

const row = { id: "s1", name: "Lê Tuấn Kiệt", className: "7A", progress: 100, score: 4, scoreMax: 10, status: "completed" as const, timestamp: "—" };
const question = (number: number, id: string) => ({
  number, questionId: id, kind: "single_choice", points: 1,
  body: { title: `Câu ${number}`, choices: [{ id: "a", label: "A", correct: true }, { id: "b", label: "B" }] }, answerKey: {},
});
const activity = {
  opens: 1, tabLeaves: 0, awayMs: 0, device: "phone", canGrantRetake: true,
  questions: [question(2, "q2"), question(1, "q1")],
  answers: { q1: { choiceId: "b" }, q2: { choiceId: "a" } },
  questionMs: { q1: 30_000, q2: 10_000 },
  log: [{ type: "open", at: "2026-12-03T01:00:00Z", device: "phone" }],
};

function renderDrawer(kind = "testing") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <StudentProgressDrawer assignmentId="a1" assignmentKind={kind} classWrong={new Map()} onClose={vi.fn()} reviews={undefined} row={row} />
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  apiRequest.mockReset();
  loadAttemptLog.mockReset();
});

describe("StudentProgressDrawer", () => {
  it("lists the attempt in package order with the time per question, the average and the device", async () => {
    apiRequest.mockResolvedValue(activity);
    renderDrawer();
    const review = await screen.findByRole("heading", { name: "Xem bài làm" });
    const items = within(review.parentElement as HTMLElement).getAllByRole("listitem").map((li) => li.textContent);
    expect(items[0]).toContain("30 giây");
    expect(items[1]).toContain("10 giây");
    expect(screen.getByText("TB mỗi câu").nextSibling?.textContent).toBe("20 giây");
    expect(screen.getByText("Thiết bị").nextSibling?.textContent).toBe("điện thoại");
    expect(screen.getByText("Mở bài trên điện thoại")).toBeTruthy();
  });

  it("lets the cheating note wrap, so the teacher can read all of it", async () => {
    renderDrawer();
    const cell = (await screen.findByText("Dấu hiệu gian lận")).nextElementSibling!;
    expect(cell.className).not.toContain("noWrap");
  });

  it("grants a retake only after the confirm dialog", async () => {
    apiRequest.mockImplementation((_url: string, init?: { method?: string }) =>
      Promise.resolve(init?.method === "POST" ? { assignmentId: "a1", studentId: "s1" } : activity));
    renderDrawer();
    fireEvent.click(await screen.findByRole("button", { name: "Cho làm lại" }));
    expect(apiRequest.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);
    fireEvent.click(within(screen.getByRole("dialog", { name: "Cho em làm lại?" })).getByRole("button", { name: "Cho làm lại" }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith(expect.stringContaining("/progress/students/s1/retake"), expect.objectContaining({ method: "POST" })));
  });

  it("hides the retake when the server does not allow it", async () => {
    apiRequest.mockResolvedValue({ ...activity, canGrantRetake: false });
    renderDrawer();
    await screen.findByRole("heading", { name: "Xem bài làm" });
    expect(screen.queryByRole("button", { name: "Cho làm lại" })).toBeNull();
  });

  it("Luyện tập: picks an earlier attempt from the attempt log", async () => {
    apiRequest.mockResolvedValue(activity);
    loadAttemptLog.mockResolvedValue({ kind: "training", attemptCount: 2, attempts: [{ attemptId: "t1", number: 1 }, { attemptId: "t2", number: 2 }] });
    renderDrawer("training");
    fireEvent.mouseDown(await screen.findByRole("combobox", { name: "Chọn lần làm" }));
    fireEvent.click(await screen.findByRole("option", { name: "Lần 1" }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith(expect.stringContaining("attemptId=t1"), expect.anything()));
  });
});

describe("drawer helpers", () => {
  it("names the device and the open in words; no hint reads as before", () => {
    expect(deviceLabel("tablet")).toBe("máy tính bảng");
    expect(deviceLabel("toaster")).toBe("");
    expect(activityText({ type: "open", at: "", device: "desktop" })).toBe("Mở bài trên máy tính");
    expect(activityText({ type: "open", at: "" })).toBe("Mở bài");
  });

  it("averages only the questions with measured time", () => {
    expect(averageQuestionMs({ a: 10_000, b: 0, c: 20_000 })).toBe(15_000);
    expect(averageQuestionMs({})).toBeNull();
    expect(averageQuestionMs(undefined)).toBeNull();
  });

  it("sums up a reminder send in one line", () => {
    expect(reminderSummary({ results: [
      { studentId: "a", status: "sent" }, { studentId: "b", status: "sent" },
      { studentId: "c", status: "rate_limited" }, { studentId: "d", status: "skipped" },
    ] })).toBe("Đã nhắc 2 em · 1 em vừa được nhắc, nhắc lại sau 10 phút · 1 em đã nộp hoặc chưa có tài khoản");
    expect(reminderSummary({ results: [] })).toBe("Chưa nhắc em nào");
  });

  it("refetches answers on marks or hand-in changes, not on presence", () => {
    const base = { s1: { studentId: "s1", status: "in_progress", marks: "c-", answered: 1, hidden: false } };
    const signature = liveAnswersSignature(base);
    expect(liveAnswersSignature({ s1: { ...base.s1, hidden: true } })).toBe(signature);
    expect(liveAnswersSignature({ s1: { ...base.s1, marks: "cw", answered: 2 } })).not.toBe(signature);
    expect(liveAnswersSignature({ s1: { ...base.s1, status: "submitted" } })).not.toBe(signature);
  });
});
