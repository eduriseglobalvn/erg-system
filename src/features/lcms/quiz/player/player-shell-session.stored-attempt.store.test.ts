import { beforeEach, expect, it, vi } from "vitest";

import type { QuizPackage } from "@/domain/quiz/types";

const { apiRequest } = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  apiRequest,
  hasApiBase: () => true,
}));

const quizPackage = { id: "pkg", quizId: "quiz-1", contentHash: "hash-1", quizVersion: "v1" } as QuizPackage;

import { localQuizAttemptStore, saveAttemptDraft } from "@/features/lcms/quiz/quiz-runtime";
import { createFreshLocalSession, ensureServerAttempt } from "./player-shell-session";

beforeEach(async () => {
  apiRequest.mockReset();
  window.localStorage.clear();
  await localQuizAttemptStore.clearAllSessions();
});

it("an attempt kept on the device that the server closed is replaced, and the device's answers go to the new one", async () => {
  // An earlier visit left this on the device: started on the server, one question answered.
  const fresh = await createFreshLocalSession("assignment-1", quizPackage);
  const started = await localQuizAttemptStore.markServerStarted(fresh, { attemptId: "attempt-closed-later" });
  await localQuizAttemptStore.saveSession({ ...started, answers: { q1: "a" } as never });

  // This visit: the server handed that attempt in meanwhile and opens a new one.
  const stored = await localQuizAttemptStore.getSession("assignment-1", "quiz-1");
  expect(stored).toMatchObject({ attemptId: "attempt-closed-later", serverStarted: true, status: "in_progress" });
  apiRequest.mockResolvedValueOnce({ attemptId: "attempt-new" });
  const resumed = await ensureServerAttempt(stored!, quizPackage, "elearning");

  expect(resumed.attemptId).toBe("attempt-new");
  expect(resumed.answers).toEqual({ q1: "a" });
  expect((apiRequest.mock.calls[0][1].headers as Record<string, string>)["X-Idempotency-Key"]).not.toBe(fresh.startIdempotencyKey);
  expect(resumed.submitIdempotencyKey).not.toBe(fresh.submitIdempotencyKey);
  expect(await localQuizAttemptStore.getSession("assignment-1", "quiz-1")).toMatchObject({ attemptId: "attempt-new" });

  // The next save goes to the new attempt.
  apiRequest.mockResolvedValueOnce({ id: "attempt-new", status: "in_progress", answers: {} });
  await saveAttemptDraft({ attemptId: resumed.attemptId, payload: { answers: resumed.answers } as never, portal: "elearning" }).catch(() => undefined);
  expect(String(apiRequest.mock.calls[1][0])).toContain("attempt-new");
});

it("a resumed attempt takes the deadline in force now, not the one kept on the device (#697)", async () => {
  const fresh = await createFreshLocalSession("assignment-1", quizPackage);
  await localQuizAttemptStore.markServerStarted(fresh, {
    attemptId: "attempt-extended",
    policySnapshot: { deadlineAt: "2027-01-01T05:00:00Z", durationMinutes: 60, startedAt: "2027-01-01T04:00:00Z" },
  });
  const stored = await localQuizAttemptStore.getSession("assignment-1", "quiz-1");

  // The teacher has given 30 more minutes since; this page may have no socket to hear it.
  // The server's durationMinutes stays the value at start: only its deadlineAt is current.
  apiRequest.mockReset();
  apiRequest.mockResolvedValueOnce({ attemptId: "attempt-extended", policySnapshot: { deadlineAt: "2027-01-01T05:30:00Z", durationMinutes: 60 } });
  const resumed = await ensureServerAttempt(stored!, quizPackage, "elearning");

  expect(resumed).toMatchObject({ attemptId: "attempt-extended", deadlineAt: "2027-01-01T05:30:00Z", durationMinutes: 60, serverStartedAt: "2027-01-01T04:00:00Z" });
  expect(await localQuizAttemptStore.getSession("assignment-1", "quiz-1")).toMatchObject({ deadlineAt: "2027-01-01T05:30:00Z" });
});

it("the minutes given since the start are read back from the device (#697)", async () => {
  const fresh = await createFreshLocalSession("assignment-1", quizPackage);
  await localQuizAttemptStore.saveSession({ ...fresh, laterDurationMinutes: 45 });

  expect((await localQuizAttemptStore.getSession("assignment-1", "quiz-1"))?.laterDurationMinutes).toBe(45);
});

it("a second machine starts with the assignment's current minutes (#697)", async () => {
  const fresh = await createFreshLocalSession("assignment-1", quizPackage);
  const started = await localQuizAttemptStore.markServerStarted(fresh, { attemptId: "server-1", policySnapshot: { durationMinutes: 15, currentDurationMinutes: 45 } });

  expect(started).toMatchObject({ durationMinutes: 15, laterDurationMinutes: 45 });
});
