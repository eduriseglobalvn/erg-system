import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { loadContacts, openDirect, type ChatContact, type ChatConversation } from "../api/chat-api";
import { applySnapshot, resetPresence } from "../realtime/presence-store";
import { ChatPresenceBar } from "./chat-presence-bar";

vi.mock("../api/chat-api", async (actual) => ({ ...(await actual<object>()), loadContacts: vi.fn(), openDirect: vi.fn() }));

const contact = (userId: string, displayName: string, role: string, academicClassId: string) =>
  ({ userId, displayName, role, academicClassId, classLabel: academicClassId }) as ChatContact;

const onOpened = vi.fn();
const bar = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <ChatPresenceBar classId="k1" onOpened={onOpened} />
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
    expect(await screen.findByText("Đang hoạt động · 0")).toBeInTheDocument();
    act(() => applySnapshot([{ userId: "u1" }, { userId: "u3" }, { userId: "u4" }]));
    expect(screen.getByText("Đang hoạt động · 1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Bảo Ngọc/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Đức Huy|Cô Hạnh|Lớp Khác/ })).toBeNull();
  });

  it("nhanTinOpensDirectConversation", async () => {
    vi.mocked(openDirect).mockResolvedValue({ id: "c9" } as ChatConversation);
    applySnapshot([{ userId: "u1" }]);
    bar();
    fireEvent.click(await screen.findByRole("button", { name: /Bảo Ngọc/ }));
    fireEvent.click(screen.getByRole("button", { name: "Nhắn tin" }));
    await waitFor(() => expect(onOpened).toHaveBeenCalledWith("c9"));
    expect(openDirect).toHaveBeenCalledWith("elearning", "u1");
  });
});
