import { focusManager, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api-client/errors";
import { appQueryClient, reportQueryError } from "@/lib/query-client";

import { loadReport, loadReports, resolveReport, type ChatMessage, type ChatReport } from "../api/chat-api";
import { useTeacherReports } from "../api/teacher-reports-query";
import { TeacherReportsPage } from "./teacher-reports-page";

const toastError = vi.hoisted(() => vi.fn());
const account = vi.hoisted(() => ({ id: "t1" }));
vi.mock("sonner", () => ({ toast: { error: toastError, success: vi.fn() } }));
vi.mock("@/platform/auth/api/auth-storage", async (actual) => ({ ...(await actual<object>()), getAuthScope: () => ({ accountId: account.id }) }));
vi.mock("../api/chat-api", async (actual) => ({ ...(await actual<object>()), loadReport: vi.fn(), loadReports: vi.fn(), resolveReport: vi.fn(async () => true) }));

const message = { id: "m1", conversationId: "c1", senderId: "u2", body: "Tin xấu", attachments: [], createdAt: "2026-12-22T13:12:00Z" } as unknown as ChatMessage;
const report = {
  id: "r1", reason: "Nói tục", reporterId: "u1", conversationId: "c1", createdAt: "2026-12-22T13:20:00Z", resolvedAt: null, message,
  sender: { userId: "u2", displayName: "Minh Quân", classLabel: "Lớp 9A2", schoolName: "THCS Thử" },
  reporter: { userId: "u1", displayName: "Bảo Ngọc", classLabel: "Lớp 9A2", schoolName: "THCS Thử" },
} as unknown as ChatReport;
const forbidden = new ApiClientError("You may not read reported messages.", "GRAPHQL_ERROR", 200, [{ extensions: { code: "FORBIDDEN" } }]);

beforeEach(() => {
  account.id = "t1";
  window.history.replaceState(null, "", "/teacher/reported-messages");
  vi.mocked(loadReports).mockResolvedValue([report]);
  vi.mocked(loadReport).mockResolvedValue({ report, context: [message], people: [report.sender!] });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

function Badge() {
  return <output aria-label="badge">{useTeacherReports(true).data?.length ?? "hidden"}</output>;
}
function renderPage() {
  // The app's own caches, so a toast or a retry the app would do shows up here too.
  const client = new QueryClient({ queryCache: new QueryCache({ onError: reportQueryError }), defaultOptions: appQueryClient.getDefaultOptions() });
  render(<QueryClientProvider client={client}><Badge /><TeacherReportsPage /></QueryClientProvider>);
  return client;
}
const badge = () => screen.getByRole("status", { name: "badge" });

it("lists the report and drops it from list and badge once handled", async () => {
  renderPage();
  fireEvent.click(await screen.findByRole("button", { name: /Nói tục/ }));
  expect(badge()).toHaveTextContent("1");
  expect(screen.getByText(/Người báo cáo: Bảo Ngọc/)).toBeInTheDocument();
  vi.mocked(loadReports).mockResolvedValue([]);
  fireEvent.click(await screen.findByRole("button", { name: "Đã xử lý" }));
  expect(await screen.findByText("Không có tin nào cần xử lý")).toBeInTheDocument();
  expect(resolveReport).toHaveBeenCalledWith("lms", "r1");
  expect(loadReport).toHaveBeenCalledWith("lms", "r1", expect.anything());
  expect(badge()).toHaveTextContent("0");
});

it("shows handled reports on their own tab, without the button", async () => {
  const done = { ...report, resolvedAt: "2026-12-23T01:00:00Z" } as ChatReport;
  vi.mocked(loadReports).mockImplementation(async (_portal, openOnly) => (openOnly === false ? [done] : []));
  vi.mocked(loadReport).mockResolvedValue({ report: done, context: [message], people: [] });
  renderPage();
  fireEvent.click(await screen.findByRole("tab", { name: "Đã xử lý" }));
  fireEvent.click(await screen.findByRole("button", { name: /Nói tục/ }));
  await screen.findByRole("heading", { name: "Tin bị báo cáo", level: 2 });
  expect(screen.queryByRole("button", { name: "Đã xử lý" })).not.toBeInTheDocument();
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
  vi.mocked(loadReport).mockResolvedValue({ report, context: [message, { ...message, id: "m9", body: "Tin mới" }], people: [] });
  await act(async () => { await client.refetchQueries(); });
  await screen.findByText("Tin mới");
  expect(scrollTo).toHaveBeenCalledTimes(1);
  vi.unstubAllGlobals();
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollTo;
});
