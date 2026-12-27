import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { useActiveErgScheme, useStudentTheme } from "./student-theme-store";
import { useNoelPhase } from "./use-noel-phase";

beforeEach(() => vi.useFakeTimers({ now: new Date(2026, 11, 24, 23, 58) }));
afterEach(() => vi.useRealTimers());

it("moves a page left open to the greeting on the 25th and to the New Year look on the 27th", () => {
  const page = renderHook(() => {
    useStudentTheme("s1");
    return [useNoelPhase(), useActiveErgScheme()];
  });
  expect(page.result.current).toEqual(["countdown", "noel"]);
  act(() => vi.advanceTimersByTime(3 * 60_000));
  expect(page.result.current).toEqual(["day", "noel"]);
  vi.setSystemTime(new Date(2026, 11, 26, 23, 59, 30));
  act(() => vi.advanceTimersByTime(60_000));
  expect(page.result.current).toEqual([null, "new-year"]);
});

it("starts Christmas on a page opened on the 19th", () => {
  vi.setSystemTime(new Date(2026, 11, 19, 23, 59, 30));
  const page = renderHook(() => {
    useStudentTheme("s1");
    return [useNoelPhase(), useActiveErgScheme()];
  });
  expect(page.result.current).toEqual([null, "light"]);
  act(() => vi.advanceTimersByTime(60_000));
  expect(page.result.current).toEqual(["countdown", "noel"]);
});
