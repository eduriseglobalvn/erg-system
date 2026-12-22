import { renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { useNoelTime } from "./use-noel-time";

afterEach(() => vi.useRealTimers());

it("checks the clock every minute at Christmas and runs nothing the rest of the year", () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 23, 12) });
  const season = renderHook(() => useNoelTime());
  expect(vi.getTimerCount()).toBe(1);
  season.unmount();
  vi.setSystemTime(new Date(2027, 2, 10, 12));
  renderHook(() => useNoelTime());
  expect(vi.getTimerCount()).toBe(0);
});
