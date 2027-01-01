import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

// The shell is at its size budget: the winter wall is a chunk of its own, and the form must not depend on it.
const { fetched } = vi.hoisted(() => ({ fetched: vi.fn() }));
vi.mock("@/components/seasonal/noel-auth-wall", () => {
  fetched();
  throw new Error("chunk gone");
});
afterEach(() => vi.useRealTimers());

it.each([
  ["on an everyday date, without fetching the wall", new Date(2027, 2, 10, 9), 0],
  ["at Christmas when the wall cannot be fetched", new Date(2026, 11, 23, 9), 1],
])("shows the plain form %s", async (_name, now, times) => {
  vi.useFakeTimers({ now, shouldAdvanceTime: true });
  vi.resetModules();
  const { AuthPageBackdrop } = await import("./auth-page-layout");
  render(<AuthPageBackdrop><section>form</section></AuthPageBackdrop>);
  await act(() => vi.advanceTimersByTimeAsync(1000));
  expect(screen.getByText("form")).toBeTruthy();
  expect(screen.queryByText("Giáng sinh an lành!")).toBeNull();
  expect(fetched).toHaveBeenCalledTimes(times);
});
