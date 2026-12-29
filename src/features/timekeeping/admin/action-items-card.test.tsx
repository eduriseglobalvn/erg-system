import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ActionItem, PunchReminder, TodayPerson } from "../api/timekeeping-types";
import { ActionItemsCard } from "./action-items-card";

const h = vi.hoisted(() => ({ api: { remind: vi.fn() }, toast: vi.fn() }));
vi.mock("../api/timekeeping-admin-api", () => ({ timekeepingAdminApi: h.api }));
vi.mock("sonner", () => ({ toast: { success: h.toast, error: vi.fn() } }));

const ITEMS: ActionItem[] = [
  { kind: "NOT_PUNCHED_PERIOD_SOON", targetId: "u1", userId: "u1", userName: "Lê Thị B", label: "Chưa chấm công, có tiết trong 30 phút tới" },
  { kind: "REQUEST_OVERDUE", targetId: "r9", userId: "u2", userName: "Trần C", label: "Đơn ĐN-01 quá hạn duyệt hơn 24 giờ" },
  { kind: "UNCOVERED_PERIODS", targetId: "p1", label: "2 tiết chưa có người dạy thay" },
];

const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000).toISOString();

function renderCard(reminders?: readonly PunchReminder[], people?: TodayPerson[]) {
  const handlers = { onOpen: vi.fn(), onView: vi.fn() };
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(<QueryClientProvider client={client}><ActionItemsCard items={ITEMS} reminders={reminders} people={people} {...handlers} /></QueryClientProvider>);
  return handlers;
}

afterEach(() => vi.clearAllMocks());

describe("ActionItemsCard", () => {
  it("reminds the item's user and says so", async () => {
    h.api.remind.mockResolvedValue({ sent: 1, skipped: 0 });
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Nhắc Lê Thị B" }));
    await waitFor(() => expect(h.api.remind).toHaveBeenCalledWith(["u1"], expect.any(String)));
    await waitFor(() => expect(h.toast).toHaveBeenCalledWith("Đã nhắc Lê Thị B"));
  });

  it("names the person of each item, since the label does not", () => {
    renderCard();
    expect(screen.getByText("Lê Thị B:")).toBeInTheDocument();
    expect(screen.getByText("Trần C:")).toBeInTheDocument();
  });

  it("opens an overdue request and hides items without a known kind (no substitute assignment, D15)", () => {
    const { onOpen } = renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Mở đơn của Trần C" }));
    expect(onOpen).toHaveBeenCalledWith(ITEMS[1]);
    expect(screen.queryByText(/người dạy thay/)).not.toBeInTheDocument();
    expect(screen.queryByText("Phân công")).not.toBeInTheDocument();
  });
});

describe("ActionItemsCard reminders", () => {
  it("offers 'Nhắc lại' with how often and how long ago, only for the person reminded", () => {
    renderCard([{ userId: "u1", at: minutesAgo(32) }, { userId: "u1", at: minutesAgo(12) }]);
    expect(screen.getByRole("button", { name: "Nhắc lại Lê Thị B" })).toHaveTextContent("Nhắc lại");
    expect(screen.getByText("Đã nhắc 2 lần · gần nhất 12 phút trước")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nhắc Lê Thị B" })).not.toBeInTheDocument();
  });
});

describe("ActionItemsCard canRemind", () => {
  it("keeps the row but has no button for someone the server says cannot be reminded", () => {
    renderCard(undefined, [{ userId: "u1", canRemind: false }]);
    expect(screen.getByText("Lê Thị B:")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nhắc Lê Thị B" })).not.toBeInTheDocument();
  });

  it.each([["canRemind is missing", [{ userId: "u1" }]], ["the person is not listed", [{ userId: "zz", canRemind: false }]]])("keeps the button when %s", (_, people) => {
    renderCard(undefined, people);
    expect(screen.getByRole("button", { name: "Nhắc Lê Thị B" })).toBeInTheDocument();
  });
});
