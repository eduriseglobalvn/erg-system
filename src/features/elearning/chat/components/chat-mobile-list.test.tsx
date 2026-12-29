import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ChatContact } from "../api/chat-api";
import { applySnapshot, resetPresence } from "../realtime/presence-store";
import { ChatMobileList } from "./chat-mobile-list";

const contacts = Array.from({ length: 40 }, (_, i) => ({ userId: `u${i}`, displayName: `Bạn Số ${i}`, role: "STUDENT", academicClassId: "k1", classLabel: "7A" }) as ChatContact);
const onOpenPerson = vi.fn();
const list = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { enabled: false } } })}>
    <ChatMobileList contacts={contacts} onCompose={vi.fn()} onGroup={vi.fn()} onOpenPerson={onOpenPerson} onReport={vi.fn()} onShowNotices={vi.fn()}>{null}</ChatMobileList>
  </QueryClientProvider>,
);

afterEach(() => { cleanup(); resetPresence(); });

describe("chat list on a phone", () => {
  it("leaves no empty row while nobody is online", () => {
    list();
    expect(screen.queryByRole("group", { name: "Đang hoạt động" })).toBeNull();
  });

  it("shows who is online wherever they are in the class list, and a tap opens the chat", () => {
    applySnapshot([{ userId: "u2" }, { userId: "u39" }]);
    list();
    const row = within(screen.getByRole("group", { name: "Đang hoạt động" }));
    expect(row.getAllByRole("button")).toHaveLength(2);
    fireEvent.click(row.getByRole("button", { name: "Bạn Số 39" }));
    expect(onOpenPerson).toHaveBeenCalledWith(contacts[39]);
  });
});
