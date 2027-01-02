import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { loadPeerLocks, setPeerLock, type ChatPeerLock } from "../api/chat-api";
import { ChatComposer } from "./chat-composer";
import { TeacherChatLockDialog } from "./chat-peer-locks";
import { ChatSchoolLocks } from "./chat-school-locks";

vi.mock("../api/chat-api", async (actual) => ({ ...(await actual<object>()), loadPeerLocks: vi.fn(), setPeerLock: vi.fn() }));

const may = vi.hoisted(() => ({ wide: false }));
vi.mock("@/platform/auth/access/my-access", async (actual) => ({ ...(await actual<object>()), useMyAccess: () => ({ can: () => may.wide }) }));

const row = (scope: string, scopeId: string, extra: Partial<ChatPeerLock> = {}) => ({
  scope, scopeId, name: scopeId, schoolId: "s1", schoolName: "THCS A", locked: false, lockedAt: null, lockedByName: null, lockedAbove: null, ...extra,
}) as ChatPeerLock;
const show = (ui: ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const toggle = (name: string) => screen.findByRole("switch", { name: `Cho học sinh nhắn trong phòng lớp và nhóm: ${name}` });

beforeEach(() => { may.wide = false; vi.clearAllMocks(); vi.mocked(setPeerLock).mockResolvedValue(true); });
afterEach(cleanup);

it("a teacher locks one class, or every class of a school that is still open", async () => {
  vi.mocked(loadPeerLocks).mockResolvedValue([row("CLASS", "9A1"), row("CLASS", "9A2", { locked: true, lockedByName: "Cô Lan" }), row("CLASS", "9A3")]);
  show(<TeacherChatLockDialog onClose={vi.fn()} open />);
  expect(await toggle("9A1")).toBeChecked();
  expect(await toggle("9A2")).not.toBeChecked();
  expect(screen.getByText(/Đang khoá · Cô Lan/)).toBeInTheDocument();

  fireEvent.click(await toggle("9A2"));
  await waitFor(() => expect(setPeerLock).toHaveBeenCalledWith("lms", "CLASS", "9A2", false));
  vi.mocked(setPeerLock).mockClear();
  await waitFor(() => expect(screen.getByRole("button", { name: "Khoá tất cả lớp" })).toBeEnabled());
  fireEvent.click(screen.getByRole("button", { name: "Khoá tất cả lớp" }));
  await waitFor(() => expect(vi.mocked(setPeerLock).mock.calls).toEqual([["lms", "CLASS", "9A1", true], ["lms", "CLASS", "9A3", true]]));
});

it("a class locked by the school cannot be opened by the teacher", async () => {
  vi.mocked(loadPeerLocks).mockResolvedValue([row("CLASS", "9A1", { lockedAbove: "SCHOOL" })]);
  show(<TeacherChatLockDialog onClose={vi.fn()} open />);
  expect(await toggle("9A1")).toBeDisabled();
  expect(await toggle("9A1")).not.toBeChecked();
  expect(screen.getByText("Nhà trường đang khoá")).toBeInTheDocument();
});

it("an admin in the teacher portal also gets the schools they do not teach in", async () => {
  may.wide = true;
  vi.mocked(loadPeerLocks).mockImplementation(async (_portal, admin) => (admin
    ? [row("TENANT", "t", { name: "" }), row("SCHOOL", "THCS A"), row("SCHOOL", "THCS B", { schoolId: "s2" })]
    : [row("CLASS", "9A1")]));
  show(<TeacherChatLockDialog onClose={vi.fn()} open />);
  fireEvent.click(await toggle("THCS B"));
  await waitFor(() => expect(setPeerLock).toHaveBeenCalledWith("lms", "SCHOOL", "THCS B", true));
  expect(await toggle("THCS A")).toBeInTheDocument();
  expect(await toggle("9A1")).toBeInTheDocument();
  expect(screen.queryByRole("switch", { name: /Toàn hệ thống/ })).toBeNull();
});

it("a plain teacher never asks for the schools", async () => {
  vi.mocked(loadPeerLocks).mockResolvedValue([row("CLASS", "9A1")]);
  show(<TeacherChatLockDialog onClose={vi.fn()} open />);
  await toggle("9A1");
  expect(vi.mocked(loadPeerLocks).mock.calls.every(([, admin]) => !admin)).toBe(true);
});

it("an admin locks the whole system", async () => {
  vi.mocked(loadPeerLocks).mockResolvedValue([row("TENANT", "t", { name: "" }), row("SCHOOL", "THCS A")]);
  show(<ChatSchoolLocks />);
  fireEvent.click(await toggle("Toàn hệ thống"));
  await waitFor(() => expect(setPeerLock).toHaveBeenCalledWith("lcms", "TENANT", "t", true));
  expect(await toggle("THCS A")).toBeInTheDocument();
});

it("a locked conversation tells the student who they can still write to", () => {
  show(<ChatComposer conversationId="c1" peerLocked portal="elearning" readOnly />);
  expect(screen.getByRole("textbox", { name: "Nội dung tin nhắn" })).toBeDisabled();
  expect(screen.getByText("Nhắn tin giữa học sinh đang được khoá. Em vẫn nhắn được cho giáo viên và IT.")).toBeInTheDocument();
});

it("an admin opens the classes of one school and locks one", async () => {
  vi.mocked(loadPeerLocks).mockImplementation(async (_portal, _admin, _signal, schoolId) => (schoolId
    ? [row("CLASS", "9A1"), row("CLASS", "9A2", { locked: true })]
    : [row("TENANT", "t", { name: "" }), row("SCHOOL", "THCS A", { classCount: 14, lockedClassCount: 2 }), row("SCHOOL", "THCS B", { classCount: 9, lockedClassCount: 0, locked: true, lockedByName: "Admin" })]));
  show(<ChatSchoolLocks />);
  expect(await screen.findByText("Theo trường · 2 trường")).toBeInTheDocument();
  expect(screen.getAllByText(/2 \/ 14 lớp/).length).toBeGreaterThan(0);
  fireEvent.click(screen.getAllByRole("button", { name: "Xem lớp của THCS A" })[0]);
  fireEvent.click(await toggle("9A1"));
  await waitFor(() => expect(setPeerLock).toHaveBeenCalledWith("lcms", "CLASS", "9A1", true));
  expect(loadPeerLocks).toHaveBeenCalledWith("lcms", true, expect.anything(), "THCS A");
});

it("a student with their own lock reads until when and the note, and has no box to write in", () => {
  show(<ChatComposer conversationId="c1" memberLock={{ until: "2099-01-03T09:20:00Z", note: "Không nói tục" }} portal="elearning" readOnly />);
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(screen.getByText(/Em bị khoá chat đến .* ngày 03\/01\/2099/)).toBeInTheDocument();
  expect(screen.getByText("Lời nhắn: Không nói tục")).toBeInTheDocument();
});
