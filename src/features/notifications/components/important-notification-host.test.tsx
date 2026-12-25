import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

import { mapNotificationDetail } from "../api/notification-mappers";
import type { NotificationDetailResponse } from "../api/notification-types";
import { QUIZ_ACTIVE_ATTRIBUTE } from "../push/push-floating-model";
import { ImportantNotificationHost } from "./important-notification-host";

const state = vi.hoisted(() => ({ items: [] as NotificationDetailResponse[], read: vi.fn(), ack: vi.fn() }));

vi.mock("../api/notification-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../api/notification-api")>()),
  fetchNotificationFeed: async () => ({ items: state.items.map((item) => mapNotificationDetail(item, "elearning")) }),
  fetchNotificationDetail: async (id: string) => mapNotificationDetail(state.items.find((item) => item.id === id)!, "elearning"),
  markNotificationRead: (...args: unknown[]) => state.read(...args),
  ackNotification: (...args: unknown[]) => state.ack(...args),
}));

function note(id: string, patch: Partial<NotificationDetailResponse> = {}): NotificationDetailResponse {
  return { id, title: `Tin ${id}`, body: `Nội dung ${id}`, createdAt: "2026-12-10T08:00:00+07:00", status: "unread", priorityLevel: "IMPORTANT", requireReadAck: false, ...patch };
}

function renderHost() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ImportantNotificationHost portal="elearning" />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  sessionStorage.clear();
  document.documentElement.removeAttribute(QUIZ_ACTIVE_ATTRIBUTE);
  state.items = [];
  // Once acted on, the server reports the message read and acked.
  state.read.mockReset().mockImplementation(async (id: string) => { state.items = state.items.map((item) => (item.id === id ? { ...item, status: "read" } : item)); });
  state.ack.mockReset().mockImplementation(async (id: string) => { state.items = state.items.map((item) => (item.id === id ? { ...item, ackedAt: "2026-12-10T09:00:00+07:00" } : item)); });
});

test("an unread IMPORTANT message shows as a banner with its level; Xem đầy đủ loads the whole text", async () => {
  state.items = [note("imp")];
  renderHost();
  const banner = await screen.findByRole("alert", { name: "Tin imp" });
  expect(banner).toHaveTextContent("Quan trọng");
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Xem đầy đủ" }));
  expect(await screen.findByText("Nội dung imp")).toBeInTheDocument();
});

test("an unread INFO message is a banner too", async () => {
  state.items = [note("info", { priorityLevel: "INFO" })];
  renderHost();
  expect(await screen.findByRole("alert", { name: "Tin info" })).toBeInTheDocument();
});

test("already read: nothing shows", async () => {
  state.items = [note("old", { status: "read" })];
  renderHost();
  await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("queue is oldest first with a counter; Đã đọc marks read (no ack) and shows the next", async () => {
  state.items = [note("new", { createdAt: "2026-12-11T08:00:00+07:00", priorityLevel: "URGENT" }), note("old")];
  renderHost();
  expect(await screen.findByRole("alert", { name: "Tin old" })).toHaveTextContent("1/2");

  fireEvent.click(screen.getByRole("button", { name: "Đã đọc" }));
  expect(await screen.findByRole("alert", { name: "Tin new" })).toHaveTextContent("Khẩn");
  expect(state.read).toHaveBeenCalledWith("old", "elearning");
  expect(state.ack).not.toHaveBeenCalled();
});

test("requireReadAck: Đã đọc acks it; Escape and Để sau are not offered", async () => {
  state.items = [note("ack", { priorityLevel: "INFO", requireReadAck: true, status: "read" })];
  renderHost();
  const dialog = await screen.findByRole("dialog", { name: "Tin ack" });
  expect(screen.queryByRole("button", { name: "Để sau" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Đóng" })).toBeNull();
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(screen.getByRole("dialog", { name: "Tin ack" })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Đã đọc" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(state.ack).toHaveBeenCalledWith("ack", "elearning");
  expect(state.read).not.toHaveBeenCalled();
});

test("Để sau hides it for this session only, without marking it read", async () => {
  state.items = [note("imp")];
  const first = renderHost();
  fireEvent.click(await screen.findByRole("button", { name: "Để sau" }));
  await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  expect(state.read).not.toHaveBeenCalled();
  first.unmount();

  const second = renderHost();
  await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  second.unmount();

  // A new visit (fresh session storage) shows it again while still unread.
  sessionStorage.clear();
  renderHost();
  expect(await screen.findByRole("alert", { name: "Tin imp" })).toBeInTheDocument();
});

test("waits while a quiz is open", async () => {
  document.documentElement.setAttribute(QUIZ_ACTIVE_ATTRIBUTE, "");
  state.items = [note("imp")];
  renderHost();
  await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  document.documentElement.removeAttribute(QUIZ_ACTIVE_ATTRIBUTE);
  expect(await screen.findByRole("alert", { name: "Tin imp" })).toBeInTheDocument();
});

test("a message sent as inbox-only or already expired raises no banner; one that needs an ack still does", async () => {
  state.items = [
    note("quiet", { showBanner: false }),
    note("old", { expiresAt: "2020-01-01T00:00:00+07:00" }),
    note("ack", { showBanner: false, requireReadAck: true }),
  ];
  renderHost();
  expect(await screen.findByText("Tin ack")).toBeInTheDocument();
  expect(screen.queryByText("Tin quiet")).toBeNull();
  expect(screen.queryByText("Tin old")).toBeNull();
});
