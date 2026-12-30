import { afterEach, expect, test, vi } from "vitest";

import { HEAD_START_MAX_AGE_MS, startEarly, takeEarly } from "@/lib/query-head-start";

afterEach(() => vi.useRealTimers());

test("the early request is handed out once, to the account that started it", async () => {
  const load = vi.fn(async () => "pet");
  void startEarly("pet", "student-1", load);

  expect(takeEarly("pet", "student-2")).toBeUndefined();
  // A wrong owner still uses it up: the next reader must ask the server itself.
  expect(takeEarly("pet", "student-1")).toBeUndefined();

  void startEarly("pet", "student-1", load);
  await expect(takeEarly<string>("pet", "student-1")).resolves.toBe("pet");
  expect(takeEarly("pet", "student-1")).toBeUndefined();
  expect(load).toHaveBeenCalledTimes(2);
});

test("starting again while the first is still waiting sends nothing new", async () => {
  const load = vi.fn(async () => "dashboard");
  const first = startEarly("dashboard", "student-1", load);
  const second = startEarly("dashboard", "student-1", load);

  expect(second).toBe(first);
  expect(load).toHaveBeenCalledTimes(1);
  await expect(takeEarly<string>("dashboard", "student-1")).resolves.toBe("dashboard");
});

test("an early request older than the limit is dropped, and a failed one nobody takes stays silent", async () => {
  vi.useFakeTimers();
  void startEarly("rank", "student-1", async () => "rank");
  vi.advanceTimersByTime(HEAD_START_MAX_AGE_MS + 1);
  expect(takeEarly("rank", "student-1")).toBeUndefined();

  const failed = startEarly("wallet", "student-1", () => Promise.reject(new Error("offline")));
  await expect(failed).rejects.toThrow("offline");
  await expect(takeEarly("wallet", "student-1")).rejects.toThrow("offline");
});
