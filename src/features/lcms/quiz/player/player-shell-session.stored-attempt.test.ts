import { beforeEach, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api-client/errors";
import type { LocalQuizAttemptSession } from "@/domain/quiz/quiz-runtime-types";
import type { QuizPackage } from "@/domain/quiz/types";

const { startAttempt, markServerStarted } = vi.hoisted(() => ({ startAttempt: vi.fn(), markServerStarted: vi.fn() }));

vi.mock("@/features/lcms/quiz/quiz-runtime", () => ({
  createRuntimeKey: (prefix: string) => `${prefix}-new`,
  hasServerResults: () => false,
  localQuizAttemptStore: { markServerStarted, saveSession: vi.fn() },
  saveApprovedOfflineQuizSnapshot: vi.fn(),
  startAttempt,
}));

import { ensureServerAttempt } from "./player-shell-session";

const quizPackage = { id: "pkg", quizId: "quiz", contentHash: "hash" } as QuizPackage;
const stored = (attemptId: string, patch: Partial<LocalQuizAttemptSession> = {}) => ({
  attemptId, assignmentId: "assignment", quizId: "quiz", status: "in_progress", serverStarted: true,
  answers: { q1: "a" }, clientEvents: [{ id: "e", type: "tab_hidden", createdAt: "" }],
  startIdempotencyKey: "start-old", submitIdempotencyKey: "submit-old", deadlineAt: "2026-12-25T15:00:00Z", ...patch,
}) as unknown as LocalQuizAttemptSession;

beforeEach(() => {
  startAttempt.mockReset();
  markServerStarted.mockReset().mockImplementation(async (session, result) => ({ ...session, attemptId: result.attemptId }));
});

it("resumes a stored attempt that is still open, asking the server once per page", async () => {
  startAttempt.mockResolvedValue({ attemptId: "open-1" });
  const session = stored("open-1");

  expect(await ensureServerAttempt(session, quizPackage, "elearning")).toBe(session);
  expect(await ensureServerAttempt(session, quizPackage, "elearning")).toBe(session);

  expect(startAttempt).toHaveBeenCalledTimes(1);
  // The old key would return the same attempt whether it is open or not.
  expect(startAttempt.mock.calls[0][0].idempotencyKey).toBe("start-new");
  expect(markServerStarted).not.toHaveBeenCalled();
});

it("moves the answers to the new attempt when the stored one was closed on the server", async () => {
  startAttempt.mockResolvedValue({ attemptId: "fresh-2" });

  const next = await ensureServerAttempt(stored("closed-2"), quizPackage, "elearning");

  expect(next.attemptId).toBe("fresh-2");
  expect(next.answers).toEqual({ q1: "a" });
  expect(next.submitIdempotencyKey).toBe("submit-new");
  expect(next.clientEvents).toEqual([]);
  expect(next.deadlineAt).toBeUndefined();
  // Nor do minutes given to the old attempt (#697).
  expect((await ensureServerAttempt(stored("closed-9", { laterDurationMinutes: 45 }), quizPackage, "elearning")).laterDurationMinutes).toBeUndefined();
});

it("tells the student when the stored attempt is closed and no attempt is left", async () => {
  startAttempt.mockRejectedValue(new ApiClientError("Conflict", "CONFLICT", 409));
  await expect(ensureServerAttempt(stored("closed-3"), quizPackage, "elearning")).rejects.toMatchObject({ status: 409 });
});

it("keeps working on the stored attempt when the server cannot be reached", async () => {
  startAttempt.mockRejectedValue(new ApiClientError("Network", "NETWORK", 0));
  const session = stored("offline-4");
  expect(await ensureServerAttempt(session, quizPackage, "elearning")).toBe(session);
});

it("leaves an interrupted hand-in alone", async () => {
  const session = stored("handing-in-5", { status: "submitting" });
  expect(await ensureServerAttempt(session, quizPackage, "elearning")).toBe(session);
  expect(startAttempt).not.toHaveBeenCalled();
});

it("takes the assignment's current minutes from the resume answer, and keeps what it had without them (#697)", async () => {
  const policy = { deadlineAt: "2026-12-25T16:00:00Z", durationMinutes: 15 };
  startAttempt.mockResolvedValueOnce({ attemptId: "open-7", policySnapshot: { ...policy, currentDurationMinutes: 45 } });
  expect(await ensureServerAttempt(stored("open-7"), quizPackage, "elearning")).toMatchObject({ laterDurationMinutes: 45, deadlineAt: policy.deadlineAt });

  startAttempt.mockResolvedValueOnce({ attemptId: "open-8", policySnapshot: policy });
  expect(await ensureServerAttempt(stored("open-8", { laterDurationMinutes: 30 }), quizPackage, "elearning")).toMatchObject({ laterDurationMinutes: 30 });
});

it("refreshes the clock offset from the resume answer (#697)", async () => {
  startAttempt.mockResolvedValue({ attemptId: "open-10", policySnapshot: { serverTime: new Date(Date.now() + 600_000).toISOString() } });
  const next = await ensureServerAttempt(stored("open-10", { serverClockOffsetMs: 0 }), quizPackage, "elearning");
  expect(next.serverClockOffsetMs).toBeGreaterThan(590_000);
});
