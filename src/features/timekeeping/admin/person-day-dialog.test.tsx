import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DayRecord } from "../api/timekeeping-types";
import { PersonDayDialog } from "./person-day-dialog";

const h = vi.hoisted(() => ({ api: { personDay: vi.fn(), correctDay: vi.fn() } }));
vi.mock("../api/timekeeping-admin-api", () => ({ timekeepingAdminApi: h.api }));

const RECORD: DayRecord = { userId: "u1", date: "2026-10-14", code: "KC", units: 0, shiftStart: "07:30:00", shiftEnd: "11:30:00", out: "2026-10-14T04:30:00Z", punches: [], attempts: [{ direction: "IN", tappedAt: "2026-10-14T00:24:00Z", receivedAt: "2026-10-14T01:00:00Z" }], requests: [], changes: [] };
const open = (record: DayRecord) => {
  h.api.personDay.mockResolvedValue(record);
  const onClose = vi.fn();
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><PersonDayDialog date="2026-10-14" name="GV A" onClose={onClose} userId="u1" /></QueryClientProvider>);
  return onClose;
};

beforeEach(() => vi.clearAllMocks());

describe("PersonDayDialog", () => {
  it("shows a tap that never arrived and sends only the time that was changed, with the reason", async () => {
    h.api.correctDay.mockResolvedValue({});
    const onClose = open(RECORD);
    expect(await screen.findByText(/Bấm chấm vào lúc 07:24/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Giờ vào"), { target: { value: "07:24" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu sửa công" }));
    expect(screen.getByText("Nhập lý do sửa công")).toBeInTheDocument();
    expect(h.api.correctDay).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole("textbox", { name: /Lý do/ }), { target: { value: "Máy mất mạng" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu sửa công" }));
    await waitFor(() => expect(h.api.correctDay).toHaveBeenCalledWith("u1", "2026-10-14", { inTime: "07:24", outTime: undefined, reason: "Máy mất mạng" }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("names an approved late day without hiding the real minutes", async () => {
    open({ ...RECORD, attempts: [], code: "M", lateApproved: true, lateMinutes: 61, units: 1 });
    expect(await screen.findByText("Muộn, đã duyệt")).toBeInTheDocument();
    expect(screen.getByText(/muộn 61 phút \(đã duyệt\)/)).toBeInTheDocument();
  });

  it("says why a day cannot be corrected instead of showing the form", async () => {
    open({ ...RECORD, blockCode: "PERIOD_LOCKED" });
    expect(await screen.findByText(/Kỳ công đã chốt/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Lưu sửa công" })).not.toBeInTheDocument();
  });
});
