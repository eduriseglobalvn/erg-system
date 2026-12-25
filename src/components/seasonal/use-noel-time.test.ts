import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { useNoelTime } from "./use-noel-time";

afterEach(() => vi.useRealTimers());

it("keeps turning day and evening when the season starts on an open page, and cleans up", () => {
  vi.useFakeTimers({ now: new Date(2027, 2, 10, 17, 59, 30) });
  const page = renderHook(() => useNoelTime());
  vi.setSystemTime(new Date(2026, 11, 28, 17, 59, 30));
  act(() => vi.advanceTimersByTime(60_000));
  expect(page.result.current).toBe("evening");
  vi.setSystemTime(new Date(2026, 11, 29, 5, 59, 30));
  act(() => vi.advanceTimersByTime(60_000));
  expect(page.result.current).toBe("day");
  page.unmount();
  expect(vi.getTimerCount()).toBe(0);
});

it("turns to evening at 18:00 during New Year too", () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 30, 17, 59, 30) });
  const page = renderHook(() => useNoelTime());
  expect(page.result.current).toBe("day");
  act(() => vi.advanceTimersByTime(60_000));
  expect(page.result.current).toBe("evening");
});
