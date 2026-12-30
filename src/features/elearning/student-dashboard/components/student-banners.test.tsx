import { act, render, screen } from "@testing-library/react";
import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { StudentBanners } from "./student-banners";

const { loadMyRank, fetchNotificationFeed } = vi.hoisted(() => ({ loadMyRank: vi.fn(), fetchNotificationFeed: vi.fn() }));
vi.mock("@/features/elearning/student-tier/api/student-tier-api", async (original) => ({ ...(await original<object>()), loadMyRank }));
vi.mock("@/features/notifications/api/notification-api", async (original) => ({ ...(await original<object>()), fetchNotificationFeed }));

const message = { id: "n1", title: "Bài mới", description: "Hạn 20:00", createdAt: "2026-12-30T07:00:00Z", unread: true, priorityLevel: "NORMAL" };
const never = () => new Promise(() => undefined);
const show = (props: { portal?: "elearning" | null; urgentOnly?: boolean } = {}) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <StudentBanners accountId="s1" portal="elearning" onOpen={() => undefined} {...props}><p>Trang</p></StudentBanners>
  </QueryClientProvider>,
);
const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  sessionStorage.clear();
  loadMyRank.mockResolvedValue({ paused: false, events: [], nextReset: null });
  fetchNotificationFeed.mockResolvedValue({ items: [message] });
});
afterEach(() => {
  onlineManager.setOnline(true);
  vi.useRealTimers();
});

it("shows the page together with its banner, never before it", async () => {
  let answer: (feed: unknown) => void = () => undefined;
  fetchNotificationFeed.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
  show();
  await tick(500);
  expect(screen.queryByText("Trang")).toBeNull();
  answer({ items: [message] });
  await tick(10);
  expect(screen.getByText("Trang")).toBeTruthy();
  expect(screen.getByRole("alert", { name: "Bài mới" })).toBeTruthy();
});

it("stops waiting for a banner that does not come", async () => {
  loadMyRank.mockImplementation(never);
  show();
  await tick(1_900);
  expect(screen.queryByText("Trang")).toBeNull();
  await tick(200);
  expect(screen.getByText("Trang")).toBeTruthy();
});

it("shows the page when the banners cannot be loaded", async () => {
  loadMyRank.mockRejectedValue(new Error("500"));
  fetchNotificationFeed.mockRejectedValue(new Error("500"));
  show();
  await tick(10);
  expect(screen.getByText("Trang")).toBeTruthy();
  // Not asked over and over: once here, once by each banner.
  expect(loadMyRank.mock.calls.length).toBeLessThanOrEqual(2);
});

it("does not wait offline, for a guest, or for the rank where no rank banner is shown", async () => {
  loadMyRank.mockImplementation(never);
  show({ urgentOnly: true });
  await tick(10);
  expect(screen.getByText("Trang")).toBeTruthy();
  fetchNotificationFeed.mockImplementation(never);
  show({ portal: null });
  expect(screen.getAllByText("Trang")).toHaveLength(2);
  onlineManager.setOnline(false);
  show();
  expect(screen.getAllByText("Trang")).toHaveLength(3);
});
