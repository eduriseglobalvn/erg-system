import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";

import { useRefetchAt, useSchoolPunch } from "./use-school-punch";

const api = vi.hoisted(() => ({ schoolPunch: vi.fn() }));
vi.mock("../../api/timekeeping-api", async (importOriginal) => ({ ...(await importOriginal<object>()), timekeepingApi: api }));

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

it("keeps the key of a punch that got no answer however long the retry takes", async () => {
  vi.useFakeTimers();
  api.schoolPunch.mockRejectedValue(new TypeError("Failed to fetch"));
  // The app's own default: unused cache entries go after a while.
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: 10 * 60_000 } } });
  const { result } = renderHook(() => useSchoolPunch(), { wrapper: ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children) });
  const send = async () => { await act(async () => { result.current.submit("2027-01-06", { schoolId: "s1", direction: "IN" }); await vi.advanceTimersByTimeAsync(10); }); };
  await send();
  await act(async () => { await vi.advanceTimersByTimeAsync(60 * 60_000); });
  await send();
  expect(api.schoolPunch).toHaveBeenCalledTimes(2);
  expect(api.schoolPunch.mock.calls[1][1]).toBe(api.schoolPunch.mock.calls[0][1]);
});
