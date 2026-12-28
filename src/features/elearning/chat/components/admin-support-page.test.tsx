import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { createFakeRealtime } from "@/test/fake-realtime";

import {
  loadMessages, loadReport, loadReports, loadSupportContext, loadSupportQueue, loadSupportStaff, resolveReport, updateSupport,
  type ChatConversation, type ChatMessage, type ChatReport,
} from "../api/chat-api";
import { AdminSupportPage } from "./admin-support-page";

const holder = vi.hoisted(() => ({ fake: null as unknown }));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/lib/realtime/realtime-client", () => ({ realtimeClient: () => (holder.fake as { client: unknown }).client }));
vi.mock("@/platform/auth/api/auth-storage", async (actual) => ({ ...(await actual<object>()), getAuthScope: () => ({ accountId: "it1" }) }));
vi.mock("../api/chat-api", async (actual) => ({
  ...(await actual<object>()),
  loadMessages: vi.fn(), loadReport: vi.fn(), loadReports: vi.fn(), loadSupportContext: vi.fn(), loadSupportQueue: vi.fn(),
  loadSupportStaff: vi.fn(), markRead: vi.fn(async () => true), resolveReport: vi.fn(async () => true), updateSupport: vi.fn(),
}));

const ticket = {
  id: "s1", kind: "SUPPORT", title: "Bảo Ngọc", unreadCount: 0, readOnly: false, supportStatus: "OPEN", assigneeUserId: null,
  lastMessage: null, lastMessageAt: "2026-12-22T13:12:00Z", participants: [{ userId: "u1", displayName: "Bảo Ngọc", role: "STUDENT", classLabel: "Lớp 9A2", schoolName: "THCS Thử" }],
} as unknown as ChatConversation;
const message = (id: string, senderId: string, body: string) =>
  ({ id, conversationId: "c1", senderId, body, attachments: [], createdAt: "2026-12-22T13:12:00Z" }) as unknown as ChatMessage;
const report = {
  id: "r1", reason: "Nói tục", reporterId: "u1", conversationId: "c1", createdAt: "2026-12-22T13:20:00Z", message: message("m2", "u2", "Tin xấu"),
  sender: { userId: "u2", displayName: "Minh Quân", classLabel: "Lớp 9A2", schoolName: "THCS Thử" },
  reporter: { userId: "u1", displayName: "Bảo Ngọc", classLabel: "Lớp 9A1", schoolName: "THCS Thử" },
} as unknown as ChatReport;

beforeEach(() => {
  holder.fake = createFakeRealtime();
  window.history.replaceState(null, "", "/admin/support");
  vi.mocked(loadSupportQueue).mockResolvedValue([ticket]);
  vi.mocked(loadSupportStaff).mockResolvedValue([{ userId: "it1", displayName: "Anh IT" }]);
  vi.mocked(loadSupportContext).mockResolvedValue({ userAgent: "iPhone", screen: "375x667", appVersion: "1.2", path: "/student" });
  vi.mocked(loadMessages).mockResolvedValue([message("m0", "u1", "Không in được điểm")]);
  vi.mocked(updateSupport).mockResolvedValue({ ...ticket, assigneeUserId: "it1" });
  vi.mocked(loadReports).mockResolvedValue([report]);
  vi.mocked(loadReport).mockResolvedValue({
    report, context: [message("m1", "u1", "Tin trước"), report.message, message("m3", "u1", "Tin sau"), message("m4", "t1", "Cô nhắc")],
    people: [report.sender!, report.reporter!, { userId: "t1", displayName: "Cô Lan", classLabel: null, schoolName: null }],
  });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const renderPage = () => render(<QueryClientProvider client={new QueryClient()}><AdminSupportPage /></QueryClientProvider>);
const pick = async (label: string, option: string) => {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: label }));
  fireEvent.click(await screen.findByRole("option", { name: option }));
};

it("filtersByStatus", async () => {
  renderPage();
  await screen.findByRole("button", { name: /Bảo Ngọc/ });
  expect(screen.getByText("Học sinh · Lớp 9A2 · THCS Thử")).toBeInTheDocument();
  await pick("Trạng thái", "Đang xử lý");
  await waitFor(() => expect(loadSupportQueue).toHaveBeenLastCalledWith("lcms", { status: "IN_PROGRESS" }, expect.anything()));
});

it("assignHandlerCallsUpdateSupport", async () => {
  renderPage();
  fireEvent.click(await screen.findByRole("button", { name: /Bảo Ngọc/ }));
  expect(await screen.findByText("Không in được điểm")).toBeInTheDocument();
  expect(await screen.findByText("Màn hình: 375x667")).toBeInTheDocument();
  await screen.findByRole("combobox", { name: "Người xử lý của báo lỗi" });
  await pick("Người xử lý của báo lỗi", "Anh IT");
  await waitFor(() => expect(updateSupport).toHaveBeenCalledWith("lcms", { conversationId: "s1", assigneeUserId: "it1" }));
});

it("reportDetailShowsContext", async () => {
  renderPage();
  fireEvent.click(screen.getByRole("tab", { name: "Tin bị báo cáo" }));
  fireEvent.click(await screen.findByRole("button", { name: /Nói tục/ }));
  expect(await screen.findByText("Tin trước")).toBeInTheDocument();
  expect(screen.getByText("Tin sau")).toBeInTheDocument();
  expect(loadReport).toHaveBeenCalledWith("lcms", "r1", expect.anything());
});

it("reportShowsWhoSaidItWithClassAndSchool", async () => {
  renderPage();
  fireEvent.click(screen.getByRole("tab", { name: "Tin bị báo cáo" }));
  fireEvent.click(await screen.findByRole("button", { name: /Nói tục.*Minh Quân · Lớp 9A2 · THCS Thử/ }));
  expect(await screen.findByText("Người bị báo cáo: Minh Quân · Lớp 9A2 · THCS Thử")).toBeInTheDocument();
  expect(screen.getByText("Người báo cáo: Bảo Ngọc · Lớp 9A1 · THCS Thử")).toBeInTheDocument();
  expect(screen.getByText(/^Minh Quân · Lớp 9A2 · THCS Thử · \d/)).toBeInTheDocument();
  expect(screen.getByText(/^Cô Lan · \d/)).toBeInTheDocument();
});

it("reportOfADeletedAccountSaysSo", async () => {
  vi.mocked(loadReports).mockResolvedValue([{ ...report, sender: null }]);
  vi.mocked(loadReport).mockResolvedValue({ report: { ...report, sender: null }, context: [report.message], people: [] });
  renderPage();
  fireEvent.click(screen.getByRole("tab", { name: "Tin bị báo cáo" }));
  fireEvent.click(await screen.findByRole("button", { name: /Tài khoản đã xoá/ }));
  expect(await screen.findByText("Người bị báo cáo: Tài khoản đã xoá")).toBeInTheDocument();
});

it("onlyOneContainedButton", async () => {
  renderPage();
  const contained = () => [...document.querySelectorAll(".MuiButton-contained")].map((button) => button.textContent);
  fireEvent.click(await screen.findByRole("button", { name: /Bảo Ngọc/ }));
  expect(contained()).toEqual(["Đổi trạng thái"]);
  fireEvent.click(screen.getByRole("tab", { name: "Tin bị báo cáo" }));
  fireEvent.click(await screen.findByRole("button", { name: /Nói tục/ }));
  await screen.findByText("Tin sau");
  expect(contained()).toEqual(["Đã xử lý"]);
});

it("filterChangeKeepsOpenDetailMounted", async () => {
  // Opened from a push link, so no click ever remembered the ticket.
  window.history.replaceState(null, "", "/admin/support?conversation=s1");
  renderPage();
  const reply = await screen.findByRole("textbox", { name: "Nội dung tin nhắn" });
  fireEvent.change(reply, { target: { value: "Đang viết dở" } });
  let answer: (list: ChatConversation[]) => void = () => {};
  vi.mocked(loadSupportQueue).mockReturnValue(new Promise((resolve) => { answer = resolve; }));
  await pick("Trạng thái", "Đã xong");
  expect(reply).toBeInTheDocument();
  await act(async () => answer([]));
  expect(reply).toBeInTheDocument();
  expect(reply).toHaveValue("Đang viết dở");
});

it("resolveButtonCallsResolveReport", async () => {
  renderPage();
  fireEvent.click(screen.getByRole("tab", { name: "Tin bị báo cáo" }));
  fireEvent.click(await screen.findByRole("button", { name: /Nói tục/ }));
  fireEvent.click(await screen.findByRole("button", { name: "Đã xử lý" }));
  await waitFor(() => expect(resolveReport).toHaveBeenCalledWith("lcms", "r1"));
});
