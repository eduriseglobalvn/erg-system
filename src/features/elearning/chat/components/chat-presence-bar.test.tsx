import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { loadContacts, openDirect, type ChatContact, type ChatConversation } from "../api/chat-api";
import { applySnapshot, resetPresence } from "../realtime/presence-store";
import { ChatNameCard, ChatPresenceBar } from "./chat-presence-bar";

vi.mock("../api/chat-api", async (actual) => ({ ...(await actual<object>()), loadContacts: vi.fn(), openDirect: vi.fn() }));

const contact = (userId: string, displayName: string, role: string, academicClassId: string) =>
  ({ userId, displayName, role, academicClassId, classLabel: academicClassId }) as ChatContact;

const onOpened = vi.fn();
const bar = (layout: "row" | "card" = "row") => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <ChatPresenceBar classId="k1" layout={layout} />
  </QueryClientProvider>,
);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(loadContacts).mockResolvedValue([
    contact("u1", "Bảo Ngọc", "STUDENT", "k1"),
    contact("u2", "Đức Huy", "STUDENT", "k1"),
    contact("u3", "Cô Hạnh", "TEACHER", "k1"),
    contact("u4", "Lớp Khác", "STUDENT", "k2"),
  ]);
});
afterEach(() => { cleanup(); resetPresence(); });

describe("chat presence bar", () => {
  it("presenceBarCountsOnlineClassmates", async () => {
    bar();
    await waitFor(() => expect(loadContacts).toHaveBeenCalled());
    expect(screen.queryByRole("region", { name: "Đang hoạt động" })).toBeNull();
    act(() => applySnapshot([{ userId: "u1" }, { userId: "u3" }, { userId: "u4" }]));
    expect(await screen.findByText("1 bạn")).toBeInTheDocument();
    expect(screen.getByText("Bảo Ngọc")).toBeInTheDocument();
    expect(screen.queryByText(/Đức Huy|Cô Hạnh|Lớp Khác/)).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("the side card keeps the rest of a big class behind «Xem tất cả»", async () => {
    const many = Array.from({ length: 24 }, (_, i) => contact(`m${i}`, `Bạn Số ${i}`, "STUDENT", "k1"));
    vi.mocked(loadContacts).mockResolvedValue(many);
    applySnapshot(many.map(({ userId }) => ({ userId })));
    bar("card");
    expect(await screen.findByText("24 bạn")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(8);
    fireEvent.click(screen.getByRole("button", { name: "Xem tất cả (24)" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(24);
    fireEvent.click(screen.getByRole("button", { name: "Thu gọn" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(8);
  });

  it("a teacher's name opens a conversation, a classmate's is plain text", async () => {
    vi.mocked(openDirect).mockResolvedValue({ id: "c9" } as ChatConversation);
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ChatNameCard onOpened={onOpened} userId="u3">Cô Hạnh</ChatNameCard>
        <ChatNameCard onOpened={onOpened} userId="u1">Bảo Ngọc</ChatNameCard>
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Cô Hạnh" }));
    expect(screen.getByText("Bảo Ngọc").closest("button")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Nhắn tin" }));
    await waitFor(() => expect(onOpened).toHaveBeenCalledWith("c9"));
    expect(openDirect).toHaveBeenCalledWith("elearning", "u3");
  });
});
