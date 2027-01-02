import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { handleReport, liftLock, loadBannedWords, loadReport, loadReports, loadSanctions, updateBannedWords, type ChatMessage, type ChatReport, type ChatReportDetail, type ChatSanction } from "../api/chat-api";
import { AdminChatPage } from "./admin-chat-page";

const may = vi.hoisted(() => ({ manage: true }));
const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/platform/auth/access/my-access", async (actual) => ({ ...(await actual<object>()), useMyAccess: () => ({ can: () => may.manage }) }));
vi.mock("../api/chat-api", async (actual) => ({
  ...(await actual<object>()), handleReport: vi.fn(async () => true), liftLock: vi.fn(async () => true), loadBannedWords: vi.fn(), loadReport: vi.fn(), loadReports: vi.fn(), loadSanctions: vi.fn(), updateBannedWords: vi.fn(),
}));

const message = (id: string, senderId: string, body: string) => ({ id, conversationId: "c1", senderId, body, attachments: [], createdAt: "2027-01-02T09:09:00Z" }) as unknown as ChatMessage;
const quan = { userId: "u2", displayName: "Minh Quân", classLabel: "9A2", schoolName: "THCS Thử" };
const ngoc = { userId: "u1", displayName: "Bảo Ngọc", classLabel: "9A1", schoolName: "THCS Thử" };
const report = { id: "r1", reason: "Nói tục", reporterId: "u1", conversationId: "c1", createdAt: "2027-01-02T09:10:00Z", resolvedAt: null, offenceNo: 2, message: message("m2", "u2", "Tin xấu"), sender: quan, reporter: ngoc } as unknown as ChatReport;
const other = { ...report, id: "r2", reason: "Spam", offenceNo: 1, message: message("m9", "u3", "aaa"), sender: { userId: "u3", displayName: "Lê Bình", classLabel: "7A1", schoolName: "THCS Hai" } } as ChatReport;
const sanction = { id: "x1", person: quan, kind: "REMIND", days: null, reason: "Nói tục", note: "", offenceNo: 1, createdAt: "2026-12-20T03:00:00Z", createdByName: "Cô Giang", lockedUntil: null, active: false, liftedAt: null, liftedByName: null, canLift: false } as ChatSanction;
const detail: ChatReportDetail = {
  report, context: [message("m1", "u1", "Tin trước"), report.message], people: [quan, ngoc], reportCount: 2, homeroomName: "Cô Giang", history: [sanction],
  actions: ["DISMISS", "REMIND", "LOCK", "LOCK_OPEN"], suggested: "LOCK", suggestedDays: 1,
};

beforeEach(() => {
  may.manage = true;
  vi.mocked(loadReports).mockResolvedValue([report, other]);
  vi.mocked(loadReport).mockResolvedValue(detail);
  vi.mocked(loadSanctions).mockResolvedValue([]);
  vi.mocked(loadBannedWords).mockResolvedValue({ words: ["từ một"], mode: "BLOCK" });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const open = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><AdminChatPage /></QueryClientProvider>);
const openReport = async () => { open(); fireEvent.click(await screen.findByRole("button", { name: /Minh Quân.*Nói tục.*Lần 2/ })); await screen.findByText("Tin trước"); };

it("shows the conversation, the past and the suggested step, and locks for the days picked", async () => {
  await openReport();
  expect(screen.getByText(/Bị 2 bạn báo cáo/)).toBeInTheDocument();
  expect(screen.getByText("9A2 · THCS Thử · Chủ nhiệm: Cô Giang")).toBeInTheDocument();
  expect(screen.getByText("20/12/2026: Nhắc nhở · Nói tục (Cô Giang xử lý)")).toBeInTheDocument();
  expect(screen.getByRole("radio", { name: /Khoá chat có thời hạn.*Gợi ý/ })).toBeChecked();
  expect([...document.querySelectorAll(".MuiButton-contained")].map((button) => button.textContent)).toEqual(["Khoá chat 1 ngày"]);
  fireEvent.click(screen.getByRole("button", { name: "7 ngày" }));
  fireEvent.change(screen.getByRole("textbox", { name: /Lời nhắn/ }), { target: { value: " Lần sau khoá lâu hơn " } });
  fireEvent.click(screen.getByRole("button", { name: "Khoá chat 7 ngày" }));
  await waitFor(() => expect(handleReport).toHaveBeenCalledWith("lcms", { reportId: "r1", action: "LOCK", days: 7, note: "Lần sau khoá lâu hơn" }));
  expect(await screen.findByText("Chọn một tin bị báo cáo.")).toBeInTheDocument();
});

it("closing a report sends no days and no note", async () => {
  await openReport();
  fireEvent.click(screen.getByRole("radio", { name: /Không vi phạm/ }));
  fireEvent.click(screen.getByRole("button", { name: "Đóng báo cáo" }));
  await waitFor(() => expect(handleReport).toHaveBeenCalledWith("lcms", { reportId: "r1", action: "DISMISS" }));
});

it("says so when someone else was faster", async () => {
  vi.mocked(handleReport).mockRejectedValueOnce(new Error("CHAT_REPORT_HANDLED"));
  await openReport();
  fireEvent.click(screen.getByRole("button", { name: "Khoá chat 1 ngày" }));
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Tin này đã có người khác xử lý."));
});

it("filters the list by school", async () => {
  open();
  await screen.findByRole("button", { name: /Lê Bình/ });
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Trường" }));
  fireEvent.click(await screen.findByRole("option", { name: "THCS Hai" }));
  await waitFor(() => expect(screen.queryByRole("button", { name: /Minh Quân/ })).not.toBeInTheDocument());
});

it("lists the locked students and opens one", async () => {
  vi.mocked(loadSanctions).mockResolvedValue([{ ...sanction, id: "x2", kind: "LOCK", days: 1, active: true, canLift: true, lockedUntil: "2027-01-03T09:20:00Z" }]);
  open();
  fireEvent.click(await screen.findByRole("tab", { name: "Học sinh đang bị khoá · 1" }));
  fireEvent.click(await screen.findByRole("button", { name: "Mở lại chat cho Minh Quân" }));
  await waitFor(() => expect(liftLock).toHaveBeenCalledWith("lcms", "x2"));
});

it("adds several words at once, removes one and switches to masking", async () => {
  vi.mocked(updateBannedWords).mockResolvedValue({ words: ["từ một", "từ hai"], mode: "BLOCK" });
  open();
  fireEvent.click(await screen.findByRole("tab", { name: "Từ cấm" }));
  fireEvent.click(await screen.findByRole("button", { name: "Thêm từ" }));
  const dialog = await screen.findByRole("dialog");
  fireEvent.change(within(dialog).getByRole("textbox"), { target: { value: "từ hai, , từ ba" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Thêm" }));
  await waitFor(() => expect(updateBannedWords).toHaveBeenCalledWith("lcms", { add: ["từ hai", "từ ba"] }));
  expect(await screen.findByText("Danh sách từ cấm · 2 từ")).toBeInTheDocument();
  fireEvent.click(screen.getByTitle("Bỏ từ từ hai").closest("svg")!);
  await waitFor(() => expect(updateBannedWords).toHaveBeenCalledWith("lcms", { remove: "từ hai" }));
  await waitFor(() => expect(screen.getByRole("radio", { name: /che \*\*\*/, hidden: true })).toBeEnabled());
  fireEvent.click(screen.getByRole("radio", { name: /che \*\*\*/, hidden: true }));
  await waitFor(() => expect(updateBannedWords).toHaveBeenCalledWith("lcms", { mode: "MASK" }));
});

it("support staff who do not run e-learning get neither the school locks nor the words", async () => {
  may.manage = false;
  open();
  await screen.findByRole("tab", { name: /Tin bị báo cáo/ });
  expect(screen.queryByRole("tab", { name: "Từ cấm" })).not.toBeInTheDocument();
  expect(screen.queryByRole("tab", { name: "Khoá chat theo trường" })).not.toBeInTheDocument();
});
