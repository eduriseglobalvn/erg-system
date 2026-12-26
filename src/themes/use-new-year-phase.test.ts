import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { useNewYearPhase } from "./use-new-year-phase";

beforeEach(() => vi.useFakeTimers({ now: new Date(2026, 11, 31, 23, 59, 30) }));
afterEach(() => vi.useRealTimers());

it("turns at 00:00, not at the next minute poll, and leaves no timer behind", () => {
  const page = renderHook(() => useNewYearPhase());
  expect(page.result.current).toBe("countdown");
  act(() => vi.advanceTimersByTime(30_000));
  expect(page.result.current).toBe("day");
  page.unmount();
  expect(vi.getTimerCount()).toBe(0);
});

it("drops the season at midnight and keeps watching", () => {
  vi.setSystemTime(new Date(2027, 0, 3, 23, 59, 30));
  const page = renderHook(() => useNewYearPhase());
  act(() => vi.advanceTimersByTime(30_000));
  expect(page.result.current).toBeNull();
  // The minute poll and the midnight timeout.
  expect(vi.getTimerCount()).toBe(2);
});

it("starts the season at 00:00 on a page opened on 28/12", () => {
  vi.setSystemTime(new Date(2026, 11, 28, 23, 59, 30));
  const page = renderHook(() => useNewYearPhase());
  expect(page.result.current).toBeNull();
  act(() => vi.advanceTimersByTime(30_000));
  expect(page.result.current).toBe("countdown");
});
