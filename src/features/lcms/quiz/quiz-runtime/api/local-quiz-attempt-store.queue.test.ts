import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { LocalQuizAttemptSession } from "@/domain/quiz/quiz-runtime-types";

// #697: the store writes in turn. One write that fails or never settles must not take the later ones with it.
const disk = vi.hoisted(() => ({ next: null as "hang" | "reject" | null }));
vi.mock("@/platform/offline/offline-scoped-json-store", async (original) => {
  const real = await original<typeof import("@/platform/offline/offline-scoped-json-store")>();
  return {
    ...real,
    createOfflineScopedJsonStore: () => {
      const memory = new real.MemoryScopedJsonStore();
      const set = memory.set.bind(memory);
      memory.set = (...args) => {
        const fate = disk.next;
        disk.next = null;
        if (fate === "hang") return new Promise<void>(() => {});
        if (fate === "reject") return Promise.reject(new Error("disk full"));
        return set(...args);
      };
      return memory;
    },
  };
});

import { localQuizAttemptStore as store } from "./local-quiz-attempt-store";

const scope = { accountId: "u", tenantId: "t", portal: "elearning" as const };
const session = { ...scope, assignmentId: "a", quizId: "q", attemptId: "a", status: "in_progress", answers: {}, bookmarkedQuestionIds: [], clientEvents: [] } as unknown as LocalQuizAttemptSession;
const stored = () => store.getSession("a", "q", scope);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it("a hung write holds neither the next answer nor the hand-in", async () => {
  disk.next = "hang";
  void store.saveSession(session);
  const done = vi.fn();
  void store.saveAnswer(session, "q1", { optionId: "B" } as never).then((answered) => store.markSubmitting(answered)).then(done);
  await vi.advanceTimersByTimeAsync(4000);
  expect(done).toHaveBeenCalled();
  expect(await stored()).toMatchObject({ status: "submitting", answers: { q1: { optionId: "B" } } });
});

it("a failed write reaches its caller, and the next one runs", async () => {
  disk.next = "reject";
  const failed = expect(store.saveSession(session)).rejects.toThrow("disk full");
  const next = store.saveSession({ ...session, status: "submitted" });
  await failed;
  await next;
  expect(await stored()).toMatchObject({ status: "submitted" });
});
