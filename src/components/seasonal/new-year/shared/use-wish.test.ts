import { renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { useWish } from "./use-wish";

vi.mock("./motion", () => ({ canMove: () => true }));
afterEach(() => vi.useRealTimers());

it("sends once for a double click and nothing after unmount", () => {
  vi.useFakeTimers();
  const onWish = vi.fn();
  const undo = vi.fn();
  const start = vi.fn(() => undo);
  const hook = renderHook(() => useWish(onWish));
  hook.result.current(1000, start);
  hook.result.current(1000, start);
  vi.advanceTimersByTime(1000);
  expect(start).toHaveBeenCalledOnce();
  expect(onWish).toHaveBeenCalledOnce();
  expect(undo).toHaveBeenCalledOnce();

  hook.result.current(1000, start);
  hook.unmount();
  vi.advanceTimersByTime(1000);
  expect(undo).toHaveBeenCalledTimes(2);
  expect(onWish).toHaveBeenCalledOnce();
});
