import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PunchResult } from "../../api/timekeeping-types";
import { PunchTimingDialog } from "./punch-timing-dialog";

const api = vi.hoisted(() => ({ day: vi.fn(), myRequests: vi.fn() }));
vi.mock("../../api/timekeeping-api", () => ({ timekeepingApi: api }));

const punch = (direction: "IN" | "OUT", serverTime: string) => ({ punch: { direction, serverTime } }) as PunchResult;
const day = (lateMinutes: number, earlyMinutes = 0) => ({ earlyMinutes, lateMinutes, shift: { end: "17:00:00", start: "08:00:00" }, status: "LATE_EARLY" });

function show(result: PunchResult, view: object, sent: object[] = []) {
  api.day.mockResolvedValue(view);
  api.myRequests.mockResolvedValue({ items: sent });
  const onExplain = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <PunchTimingDialog onExplain={onExplain} result={result} />
    </QueryClientProvider>,
  );
  return onExplain;
}

afterEach(() => vi.clearAllMocks());

describe("PunchTimingDialog (#583)", () => {
  it("says how late the punch was and leads to the explanation of that day", async () => {
    const onExplain = show(punch("IN", "2026-10-14T03:09:00Z"), day(129));
    expect(await screen.findByRole("dialog", { name: "Đi muộn 129 phút" })).toBeInTheDocument();
    expect(screen.getByText(/Giờ vào ca là 08:00, bạn chấm vào lúc 10:09/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Giải trình" }));
    expect(onExplain).toHaveBeenCalledWith("2026-10-14");
  });

  it("after an OUT speaks of the early leave only, and closes with Để sau", async () => {
    show(punch("OUT", "2026-10-14T09:30:00Z"), day(129, 30));
    expect(await screen.findByRole("dialog", { name: "Về sớm 30 phút" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Để sau" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("stays closed for a punch in time and for one already explained", async () => {
    show(punch("IN", "2026-10-14T01:03:00Z"), { ...day(0), status: "FULL" });
    show(punch("IN", "2026-10-14T03:09:00Z"), day(129), [{ proposedIn: "10:09:00", status: "PENDING", type: "EXPLANATION", workDate: "2026-10-14" }]);
    await waitFor(() => expect(api.day).toHaveBeenCalledTimes(2));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
