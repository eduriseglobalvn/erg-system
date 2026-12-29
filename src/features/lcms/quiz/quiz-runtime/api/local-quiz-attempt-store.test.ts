import { describe, expect, test, beforeEach } from "vitest";

import { localQuizAttemptStore } from "@/features/lcms/quiz/quiz-runtime/api/local-quiz-attempt-store";
import type { LocalQuizAttemptSession } from "@/features/lcms/quiz/quiz-runtime/types/quiz-runtime-types";

// Fixtures predate the required startIdempotencyKey; these tests do not exercise it.
const createTestSession = (input: Omit<Parameters<typeof localQuizAttemptStore.createSession>[0], "startIdempotencyKey">) =>
  localQuizAttemptStore.createSession(input as never);

const SESSION_KEY = "erg:local-quiz-attempt:v1:assignment-1:quiz-1";

describe("localQuizAttemptStore bookmarks", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await localQuizAttemptStore.clearAllSessions();
  });

  test("creates sessions with an empty bookmark list", async () => {
    const session = await createTestSession({
      assignmentId: "assignment-1",
      attemptId: "attempt-1",
      packageHash: "hash-1",
      quizId: "quiz-1",
      quizVersion: "v1",
      submitIdempotencyKey: "submit-1",
    });

    expect(session.bookmarkedQuestionIds).toEqual([]);
  });

  test("persists bookmark toggles across reloads", async () => {
    const session = await createTestSession({
      assignmentId: "assignment-1",
      attemptId: "attempt-1",
      packageHash: "hash-1",
      quizId: "quiz-1",
      quizVersion: "v1",
      submitIdempotencyKey: "submit-1",
    });

    const bookmarked = await localQuizAttemptStore.toggleBookmark(session, "question-2");
    const restored = await localQuizAttemptStore.getSession("assignment-1", "quiz-1");

    expect(bookmarked.bookmarkedQuestionIds).toEqual(["question-2"]);
    expect(restored?.bookmarkedQuestionIds).toEqual(["question-2"]);
  });

  test("does not write active attempt data to plain localStorage", async () => {
    await createTestSession({
      accountId: "student-a",
      assignmentId: "assignment-1",
      attemptId: "attempt-1",
      packageHash: "hash-1",
      portal: "elearning",
      quizId: "quiz-1",
      quizVersion: "v1",
      submitIdempotencyKey: "submit-1",
      tenantId: "tenant-a",
    });

    expect(Object.keys(window.localStorage).filter((key) => key.startsWith("erg:local-quiz-attempt:"))).toEqual([]);
  });

  test("keeps local attempt sessions separated by tenant portal and account", async () => {
    const studentA = await createTestSession({
      accountId: "student-a",
      assignmentId: "assignment-1",
      attemptId: "attempt-a",
      packageHash: "hash-1",
      portal: "elearning",
      quizId: "quiz-1",
      quizVersion: "v1",
      submitIdempotencyKey: "submit-a",
      tenantId: "tenant-a",
    });
    const studentB = await createTestSession({
      accountId: "student-b",
      assignmentId: "assignment-1",
      attemptId: "attempt-b",
      packageHash: "hash-1",
      portal: "elearning",
      quizId: "quiz-1",
      quizVersion: "v1",
      submitIdempotencyKey: "submit-b",
      tenantId: "tenant-a",
    });

    await localQuizAttemptStore.saveAnswer(studentA, "question-1", { choiceId: "a" });
    await localQuizAttemptStore.saveAnswer(studentB, "question-1", { choiceId: "b" });

    const restoredA = await localQuizAttemptStore.getSession("assignment-1", "quiz-1", {
      accountId: "student-a",
      portal: "elearning",
      tenantId: "tenant-a",
    });
    const restoredB = await localQuizAttemptStore.getSession("assignment-1", "quiz-1", {
      accountId: "student-b",
      portal: "elearning",
      tenantId: "tenant-a",
    });

    expect(restoredA?.attemptId).toBe("attempt-a");
    expect(restoredA?.answers["question-1"]).toEqual({ choiceId: "a" });
    expect(restoredB?.attemptId).toBe("attempt-b");
    expect(restoredB?.answers["question-1"]).toEqual({ choiceId: "b" });
  });

  test("defaults legacy stored sessions to an empty bookmark list", async () => {
    const legacySession = {
      version: 1,
      attemptId: "attempt-1",
      assignmentId: "assignment-1",
      quizId: "quiz-1",
      packageHash: "hash-1",
      quizVersion: "v1",
      startedAt: "2026-05-18T00:00:00.000Z",
      updatedAt: "2026-05-18T00:00:00.000Z",
      status: "in_progress",
      answers: {},
      clientEvents: [],
      submitIdempotencyKey: "submit-1",
    } satisfies Omit<LocalQuizAttemptSession, "bookmarkedQuestionIds"> & { version: number };

    window.localStorage.setItem(SESSION_KEY, JSON.stringify(legacySession));

    const restored = await localQuizAttemptStore.getSession("assignment-1", "quiz-1");

    expect(restored?.bookmarkedQuestionIds).toEqual([]);
  });

  test("persists server attempt policy without replacing it with the browser clock", async () => {
    const session = await createTestSession({
      accountId: "student-a",
      assignmentId: "assignment-1",
      attemptId: "attempt-local",
      packageHash: "hash-1",
      portal: "elearning",
      quizId: "quiz-1",
      quizVersion: "v1",
      submitIdempotencyKey: "submit-1",
      tenantId: "tenant-a",
    });

    const started = await localQuizAttemptStore.markServerStarted(session, {
      attemptId: "attempt-server",
      startedAt: "2026-06-19T01:00:00.000Z",
      policySnapshot: {
        deadlineAt: "2026-06-19T01:30:00.000Z",
        serverTimeAtStart: "2026-06-19T01:00:00.000Z",
      },
    });
    const restored = await localQuizAttemptStore.getSession("assignment-1", "quiz-1", {
      accountId: "student-a",
      portal: "elearning",
      tenantId: "tenant-a",
    });

    expect(started.attemptId).toBe("attempt-server");
    expect(started.startedAt).toBe("2026-06-19T01:00:00.000Z");
    expect(started.serverStartedAt).toBe("2026-06-19T01:00:00.000Z");
    expect(started.deadlineAt).toBe("2026-06-19T01:30:00.000Z");
    expect(typeof started.serverClockOffsetMs).toBe("number");
    expect(restored?.startedAt).toBe("2026-06-19T01:00:00.000Z");
    expect(restored?.deadlineAt).toBe("2026-06-19T01:30:00.000Z");
  });

  it("takes over the questions already checked on the server, with the answer they had (#547)", async () => {
    const session = await localQuizAttemptStore.createSession({
      accountId: "student-a", assignmentId: "assignment-9", attemptId: "attempt-local", packageHash: "hash", portal: "elearning",
      quizId: "quiz-9", quizVersion: "1", startIdempotencyKey: "start", submitIdempotencyKey: "submit", tenantId: "tenant-a",
    });
    const answer = (value: string) => ({ type: "single_choice", choiceId: value }) as never;
    const started = await localQuizAttemptStore.markServerStarted({ ...session, answers: { q1: answer("other"), q3: answer("local") } }, {
      answers: { q1: answer("checked"), q2: answer("draft"), q3: answer("old") }, attemptId: "attempt-server", checkedQuestionIds: ["q1"],
    });

    expect(started.answers).toEqual({ q1: answer("checked"), q2: answer("draft"), q3: answer("local") });
    expect(started.clientEvents.filter((event) => event.type === "answer_graded").map((event) => event.questionId)).toEqual(["q1"]);
  });
});
