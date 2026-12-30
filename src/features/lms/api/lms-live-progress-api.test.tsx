import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { LiveRows } from "@/features/lms/components/assignment-progress-live";

import { useInvalidateOnLiveAnswers } from "./lms-live-progress-api";

let visibility: DocumentVisibilityState = "visible";

beforeEach(() => {
  vi.useFakeTimers();
  visibility = "visible";
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const answering = (answered: number): LiveRows => ({ s1: { studentId: "s1", attemptId: "t1", status: "in_progress", answered, marks: "c".repeat(answered) } });

function setup() {
  const client = new QueryClient();
  const spy = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const hook = renderHook(({ rows, open }: { rows: LiveRows; open: boolean }) => useInvalidateOnLiveAnswers("a1", rows, open), {
    initialProps: { rows: {}, open: true }, wrapper,
  });
  const reloads = (part: string) => spy.mock.calls.filter(([filter]) => JSON.stringify(filter?.queryKey).includes(part)).length;
  return { ...hook, reloads, spy };
}

const wait = () => act(async () => { await vi.advanceTimersByTimeAsync(3_000); });

it("twenty answers reload the answers only; one hand-in reloads the report once", async () => {
  const { rerender, reloads } = setup();
  for (let i = 1; i <= 20; i += 1) {
    rerender({ rows: answering(i), open: true });
    await wait();
  }
  expect(reloads("questions")).toBe(20);
  expect(reloads("report")).toBe(0);
  rerender({ rows: { s1: { ...answering(20).s1, status: "submitted" } }, open: true });
  await wait();
  expect(reloads("report")).toBe(1);
});

it("answers that are not on screen are only marked stale", async () => {
  const { rerender, spy } = setup();
  rerender({ rows: answering(1), open: false });
  await wait();
  expect(spy.mock.calls.every(([filter]) => filter?.refetchType === "none")).toBe(true);
});

it("a hidden tab waits and reloads once when it is back", async () => {
  const { rerender, spy } = setup();
  visibility = "hidden";
  rerender({ rows: answering(1), open: true });
  await wait();
  rerender({ rows: answering(2), open: true });
  await act(async () => { await vi.advanceTimersByTimeAsync(300_000); });
  expect(spy).not.toHaveBeenCalled();
  visibility = "visible";
  act(() => { document.dispatchEvent(new Event("visibilitychange")); });
  expect(spy).toHaveBeenCalledTimes(2);
  act(() => { document.dispatchEvent(new Event("visibilitychange")); });
  expect(spy).toHaveBeenCalledTimes(2);
});
