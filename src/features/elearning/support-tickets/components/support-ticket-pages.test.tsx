import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/test/fixtures/student-tier-fixtures";
import { AdminSupportTicketsRoute } from "./support-ticket-pages";

const api = vi.hoisted(() => ({ loadSupportTickets: vi.fn(), replySupportTicket: vi.fn(), setSupportTicketDone: vi.fn() }));
vi.mock("@/features/elearning/support-tickets/api/support-tickets-api", async (original) => ({ ...(await original<object>()), ...api }));

const ticket = (id: string, extra: object = {}) => ({
  assignmentTitle: null, body: `Nội dung ${id}`, className: null, createdAt: "2026-12-17T03:00:00Z", createdByName: "Cô Hạnh",
  handledAt: null, handledByName: null, id, kind: "XP", replies: [], status: "OPEN", studentName: null, ...extra,
});

beforeEach(() => {
  vi.clearAllMocks();
  for (const call of [api.replySupportTicket, api.setSupportTicketDone]) call.mockResolvedValue({});
});

it("lets the staff answer and close an open ticket, and hides closed ones by default", async () => {
  api.loadSupportTickets.mockResolvedValue([ticket("t1"), ticket("t2", { status: "DONE" })]);
  renderWithQuery(<AdminSupportTicketsRoute />);
  expect(await screen.findByText("Nội dung t1")).toBeTruthy();
  expect(screen.queryByText("Nội dung t2")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Đánh dấu đã xử lý" }));
  await waitFor(() => expect(api.setSupportTicketDone).toHaveBeenCalledWith("t1", true));
  fireEvent.click(screen.getByRole("button", { name: "Trả lời" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Nội dung" }), { target: { value: "Đã kiểm tra" } });
  fireEvent.click(screen.getByRole("button", { name: "Gửi" }));
  await waitFor(() => expect(api.replySupportTicket).toHaveBeenCalledWith("lcms", "t1", "Đã kiểm tra"));
});
