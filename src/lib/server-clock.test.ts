import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { noteServerDate, serverNow, useServerNow } from "./server-clock";

const OPENS = Date.parse("2026-12-23T07:40:00Z");

beforeEach(() => vi.useFakeTimers({ now: OPENS - 5 * 60_000 }));
afterEach(() => {
  noteServerDate(new Date().toUTCString());
  vi.useRealTimers();
});

it("follows the server when the device runs 5 minutes slow", () => {
  const page = renderHook(() => useServerNow());
  expect(page.result.current).toBeLessThan(OPENS);
  act(() => noteServerDate("Wed, 23 Dec 2026 07:40:00 GMT"));
  expect(page.result.current).toBe(OPENS);
  noteServerDate(null);
  noteServerDate("not a date");
  expect(serverNow()).toBe(OPENS);
});

it("opens on a page left waiting, without a reload", () => {
  const page = renderHook(() => useServerNow());
  expect(page.result.current).toBeLessThan(OPENS);
  act(() => vi.advanceTimersByTime(5 * 60_000));
  expect(page.result.current).toBeGreaterThanOrEqual(OPENS);
});
