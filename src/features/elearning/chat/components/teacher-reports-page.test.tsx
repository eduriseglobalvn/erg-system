import { focusManager, MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api-client/errors";
import { appQueryClient, reportQueryError } from "@/lib/query-client";

import { loadReport, loadReports, loadSanctions, handleReport, type ChatMessage, type ChatReport } from "../api/chat-api";
import { useTeacherReports } from "../api/teacher-reports-query";
import { TeacherReportsPage } from "./teacher-reports-page";

const toastError = vi.hoisted(() => vi.fn());
const account = vi.hoisted(() => ({ id: "t1" }));
vi.mock("sonner", () => ({ toast: { error: toastError, success: vi.fn() } }));
vi.mock("@/platform/auth/api/auth-storage", async (actual) => ({ ...(await actual<object>()), getAuthScope: () => ({ accountId: account.id }) }));
vi.mock("../api/chat-api", async (actual) => ({ ...(await actual<object>()), loadReport: vi.fn(), loadReports: vi.fn(), handleReport: vi.fn(async () => true), loadSanctions: vi.fn(async () => []) }));

const message = { id: "m1", conversationId: "c1", senderId: "u2", body: "Tin xấu", attachments: [], createdAt: "2026-12-22T13:12:00Z" } as unknown as ChatMessage;
const report = {
  id: "r1", reason: "Nói tục", reporterId: "u1", conversationId: "c1", createdAt: "2026-12-22T13:20:00Z", resolvedAt: null, message,
  sender: { userId: "u2", displayName: "Minh Quân", classLabel: "Lớp 9A2", schoolName: "THCS Thử" },
  reporter: { userId: "u1", displayName: "Bảo Ngọc", classLabel: "Lớp 9A2", schoolName: "THCS Thử" },
} as unknown as ChatReport;
const extras = { reportCount: 1, homeroomName: "Cô Lan", history: [], actions: ["DISMISS", "REMIND", "LOCK"], suggested: "REMIND", suggestedDays: null };
const forbidden = new ApiClientError("You may not read reported messages.", "GRAPHQL_ERROR", 200, [{ extensions: { code: "FORBIDDEN" } }]);

beforeEach(() => {
  account.id = "t1";
  window.history.replaceState(null, "", "/teacher/reported-messages");
  vi.mocked(loadReports).mockResolvedValue([report]);
  vi.mocked(loadReport).mockResolvedValue({ report, context: [message], people: [report.sender!], ...extras });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.useRealTimers(); });

function Badge() {
  return <output aria-label="badge">{useTeacherReports(true).data?.length ?? "hidden"}</output>;
}
function renderPage() {
  // The app's own caches, so a toast or a retry the app would do shows up here too.
  const client = new QueryClient({ queryCache: new QueryCache({ onError: reportQueryError }), mutationCache: new MutationCache(appQueryClient.getMutationCache().config), defaultOptions: appQueryClient.getDefaultOptions() });
  render(<QueryClientProvider client={client}><Badge /><TeacherReportsPage /></QueryClientProvider>);
  return client;
}
const badge = () => screen.getByRole("status", { name: "badge" });

it("lists the report and drops it from list and badge once handled", async () => {
  renderPage();
  fireEvent.click(await screen.findByRole("button", { name: /Nói tục/ }));
  expect(badge()).toHaveTextContent("1");
  vi.mocked(loadReports).mockResolvedValue([]);
  expect(await screen.findByText(/Người báo cáo: Bảo Ngọc/)).toBeInTheDocument();
  expect(screen.queryByRole("radio", { name: /Khoá đến khi mở lại/ })).not.toBeInTheDocument();
  fireEvent.click(await screen.findByRole("button", { name: "Nhắc nhở học sinh" }));
  expect(await screen.findByText("Không có tin nào cần xử lý")).toBeInTheDocument();
  expect(handleReport).toHaveBeenCalledWith("lms", { reportId: "r1", action: "REMIND" });
  expect(loadReport).toHaveBeenCalledWith("lms", "r1", expect.anything());
  expect(badge()).toHaveTextContent("0");
});

it("shows handled reports on their own tab, without the button", async () => {
  const done = { ...report, resolvedAt: "2026-12-23T01:00:00Z" } as ChatReport;
  vi.mocked(loadReports).mockImplementation(async (_portal, openOnly) => (openOnly === false ? [done] : []));
  vi.mocked(loadReport).mockResolvedValue({ report: done, context: [message], people: [], ...extras });
  renderPage();
  fireEvent.click(await screen.findByRole("tab", { name: "Đã xử lý" }));
  fireEvent.click(await screen.findByRole("button", { name: /Nói tục/ }));
  await screen.findByRole("heading", { name: "Tin bị báo cáo", level: 2 });
  expect(screen.queryByRole("button", { name: "Nhắc nhở học sinh" })).not.toBeInTheDocument();
});

it("says there is no permission, asks once and stays silent", async () => {
  vi.mocked(loadReports).mockRejectedValue(forbidden);
  renderPage();
  expect(await screen.findByText("Bạn không có quyền xem tin bị báo cáo")).toBeInTheDocument();
  expect(badge()).toHaveTextContent("hidden");
  act(() => { focusManager.setFocused(false); focusManager.setFocused(true); });
  expect(loadReports).toHaveBeenCalledTimes(1);
  expect(toastError).not.toHaveBeenCalled();
  focusManager.setFocused(undefined);
});

it("offers a retry on a server error and does not call it a missing permission", async () => {
  vi.mocked(loadReports).mockRejectedValue(new ApiClientError("boom", "BAD", 400));
  renderPage();
  expect(await screen.findByText("Không tải được danh sách")).toBeInTheDocument();
  expect(screen.queryByText(/không có quyền/)).not.toBeInTheDocument();
  vi.mocked(loadReports).mockResolvedValue([report]);
  fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
  await waitFor(() => expect(badge()).toHaveTextContent("1"));
});

it("keeps the count when a later refetch fails", async () => {
  const client = renderPage();
  await waitFor(() => expect(badge()).toHaveTextContent("1"));
  vi.mocked(loadReports).mockRejectedValue(new ApiClientError("boom", "BAD", 400));
  await act(async () => { await client.refetchQueries(); });
  expect(badge()).toHaveTextContent("1");
  expect(toastError).not.toHaveBeenCalled();
});

it("gives the next account on the device nothing of the last one", async () => {
  const client = renderPage();
  await waitFor(() => expect(badge()).toHaveTextContent("1"));
  cleanup();
  account.id = "t2";
  vi.mocked(loadReports).mockRejectedValue(forbidden);
  render(<QueryClientProvider client={client}><Badge /></QueryClientProvider>);
  expect(badge()).toHaveTextContent("hidden");
  await waitFor(() => expect(loadReports).toHaveBeenCalledTimes(2));
  expect(badge()).toHaveTextContent("hidden");
});

it.each([[false, "smooth"], [true, "auto"]] as const)("scrolls only the message list to the reported message, once (reduced motion %s)", async (reduced, behavior) => {
  const scrollTo = vi.fn();
  HTMLElement.prototype.scrollTo = scrollTo as unknown as typeof HTMLElement.prototype.scrollTo;
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduced && query.includes("reduced-motion"), addEventListener: () => {}, removeEventListener: () => {} }));
  const client = renderPage();
  fireEvent.click(await screen.findByRole("button", { name: /Nói tục/ }));
  await waitFor(() => expect(scrollTo).toHaveBeenCalledTimes(1));
  expect(scrollTo).toHaveBeenCalledWith({ behavior, top: expect.any(Number) });
  // The scrolled box is the message list, which holds the reported message.
  expect((scrollTo.mock.contexts[0] as HTMLElement).querySelector("[data-reported]")).toHaveTextContent("Tin xấu");
  vi.mocked(loadReport).mockResolvedValue({ report, context: [message, { ...message, id: "m9", body: "Tin mới" }], people: [], ...extras });
  await act(async () => { await client.refetchQueries(); });
  await screen.findByText("Tin mới");
  expect(scrollTo).toHaveBeenCalledTimes(1);
  vi.unstubAllGlobals();
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollTo;
});

it.each([["loading", () => new Promise<ChatReport[]>(() => {}), null], ["failed", async () => { throw new ApiClientError("boom", "BAD", 400); }, "Không tải được danh sách"]] as const)(
  "does not call the handled tab empty while the open list is %s", async (_, load, shown) => {
    vi.mocked(loadReports).mockImplementation(load);
    renderPage();
    fireEvent.click(await screen.findByRole("tab", { name: "Đã xử lý" }));
    if (shown) expect(await screen.findByText(shown)).toBeInTheDocument();
    expect(screen.queryByText("Chưa có tin nào đã xử lý")).not.toBeInTheDocument();
  });

it("does not take a transport 403 for a missing permission", async () => {
  vi.mocked(loadReports).mockRejectedValue(new ApiClientError("Tenant mismatch", "FORBIDDEN", 403));
  renderPage();
  expect(await screen.findByText("Không tải được danh sách")).toBeInTheDocument();
  expect(screen.queryByText(/không có quyền/)).not.toBeInTheDocument();
});

it("never asks again after a refusal, however long the page stays open", async () => {
  vi.useFakeTimers();
  vi.mocked(loadReports).mockRejectedValue(forbidden);
  renderPage();
  await act(() => vi.advanceTimersByTimeAsync(10 * 60_000));
  expect(loadReports).toHaveBeenCalledTimes(1);
});

it("keeps the report picked since, when an earlier slow one is marked handled", async () => {
  const second = { ...report, id: "r2", reason: "Chê bạn" } as ChatReport;
  vi.mocked(loadReports).mockResolvedValue([report, second]);
  vi.mocked(loadReport).mockImplementation(async (_portal, id) => ({ report: id === "r2" ? second : report, context: [message], people: [], ...extras }));
  let finish = (_: boolean) => {};
  vi.mocked(handleReport).mockImplementationOnce(() => new Promise<boolean>((resolve) => { finish = resolve; }));
  renderPage();
  fireEvent.click(await screen.findByRole("button", { name: /Nói tục/ }));
  fireEvent.click(await screen.findByRole("button", { name: "Nhắc nhở học sinh" }));
  fireEvent.click(screen.getByRole("button", { name: /Chê bạn/ }));
  await screen.findByText("Lý do: Chê bạn");
  await act(async () => { finish(true); });
  expect(screen.getByText("Lý do: Chê bạn")).toBeInTheDocument();
});

it("tells once, in Vietnamese, that marking failed and asks the server again", async () => {
  vi.mocked(handleReport).mockRejectedValueOnce(new ApiClientError("Failed to fetch", "NETWORK_ERROR", 0));
  renderPage();
  fireEvent.click(await screen.findByRole("button", { name: /Nói tục/ }));
  const button = await screen.findByRole("button", { name: "Nhắc nhở học sinh" });
  vi.mocked(loadReports).mockClear().mockRejectedValue(new ApiClientError("Failed to fetch", "BAD", 400));
  vi.mocked(loadReport).mockClear().mockRejectedValue(new ApiClientError("Failed to fetch", "BAD", 400));
  fireEvent.click(button);
  await waitFor(() => expect(loadReport).toHaveBeenCalled());
  await waitFor(() => expect(loadReports).toHaveBeenCalled());
  await act(async () => {});
  expect(toastError).toHaveBeenCalledTimes(1);
  expect(toastError.mock.calls[0]![0]).toBe("Chưa xử lý được. Vui lòng thử lại.");
});

it("does not show the last account's handled reports to the next one", async () => {
  const done = { ...report, resolvedAt: "2026-12-23T01:00:00Z" } as ChatReport;
  vi.mocked(loadReports).mockImplementation(async (_portal, openOnly) => (openOnly === false ? [done] : []));
  const client = renderPage();
  fireEvent.click(await screen.findByRole("tab", { name: "Đã xử lý" }));
  await screen.findByRole("button", { name: /Nói tục/ });
  cleanup();
  account.id = "t2";
  vi.mocked(loadReports).mockImplementation((_portal, openOnly) => (openOnly === false ? new Promise(() => {}) : Promise.resolve([])));
  render(<QueryClientProvider client={client}><TeacherReportsPage /></QueryClientProvider>);
  fireEvent.click(await screen.findByRole("tab", { name: "Đã xử lý" }));
  await act(async () => {});
  expect(screen.queryByRole("button", { name: /Nói tục/ })).not.toBeInTheDocument();
});

it("the link of a notice opens the locks and history", async () => {
  window.history.replaceState(null, "", "/teacher/reported-messages?tab=history");
  renderPage();
  expect(await screen.findByText("Không có học sinh nào đang bị khoá.")).toBeInTheDocument();
  expect(loadSanctions).toHaveBeenCalledWith("lms", true, expect.anything());
});
