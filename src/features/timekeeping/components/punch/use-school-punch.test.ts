import { renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { useRefetchAt } from "./use-school-punch";

afterEach(() => vi.useRealTimers());

it("reads again just after the next window instant, and sets no timer once all are past or far off", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2027-01-06T13:29:00+07:00"));
  const now = () => new Date();
  const refetch = vi.fn();
  renderHook(() => useRefetchAt([{ inOpensAt: "2027-01-06T13:30:00+07:00", periodStart: "2027-01-06T14:00:00+07:00" }], now, refetch));
  vi.advanceTimersByTime(60_000);
  expect(refetch).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1_000);
  expect(refetch).toHaveBeenCalledTimes(1);

  renderHook(() => useRefetchAt([{ inOpensAt: "2027-01-01T13:30:00+07:00", outClosesAt: "2099-01-01T00:00:00+07:00" }], now, refetch));
  expect(vi.getTimerCount()).toBe(1); // only the 14:00 one of the first hook
});
