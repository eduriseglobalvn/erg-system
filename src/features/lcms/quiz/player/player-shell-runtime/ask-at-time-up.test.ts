import { beforeEach, expect, it, vi } from "vitest";

import type { LocalQuizAttemptSession } from "@/domain/quiz/quiz-runtime-types";
import type { QuizPackage } from "@/domain/quiz/types";

import { askAtTimeUp } from "./ask-at-time-up";

const getAttemptTiming = vi.hoisted(() => vi.fn());
vi.mock("@/features/lcms/quiz/quiz-runtime/api/quiz-runtime-attempt-timing-api", () => ({ getAttemptTiming }));

const at = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
const quiz = { quiz: { settings: { mode: "testing", timeLimitMinutes: 10 } } } as unknown as QuizPackage;
// Started 60 minutes ago with 60 minutes: the clock has just reached zero.
const session = () => ({ attemptId: "att-1", serverStartedAt: at(-60), deadlineAt: at(0), durationMinutes: 60, serverClockOffsetMs: 0 }) as unknown as LocalQuizAttemptSession;
const answer = (patch: object) => getAttemptTiming.mockResolvedValue({ status: "in_progress", serverTime: at(0), deadlineAt: at(0), currentDurationMinutes: 60, ...patch });

beforeEach(() => { getAttemptTiming.mockReset(); });

it("goes on with a later end", async () => {
  answer({ deadlineAt: at(30), currentDurationMinutes: 90 });
  await expect(askAtTimeUp(session(), quiz, "elearning")).resolves.toMatchObject({ kind: "later", session: { laterDurationMinutes: 90 } });
});

it("goes on when the deadline was removed and no clock is left", async () => {
  getAttemptTiming.mockResolvedValue({ status: "in_progress", serverTime: at(0), deadlineAt: null, currentDurationMinutes: 0 });
  await expect(askAtTimeUp({ ...session(), durationMinutes: undefined }, { quiz: { settings: { mode: "training" } } } as unknown as QuizPackage, "elearning")).resolves.toMatchObject({ kind: "later" });
});

it("hands in when the end is the same", async () => {
  answer({});
  await expect(askAtTimeUp(session(), quiz, "elearning")).resolves.toEqual({ kind: "submit" });
});

it.each(["submitted", "closed"])("hands nothing in for an attempt the server reports as %s", async (status) => {
  answer({ status });
  await expect(askAtTimeUp(session(), quiz, "elearning")).resolves.toEqual({ kind: "closed" });
});

it("hands in as before when the question fails", async () => {
  getAttemptTiming.mockRejectedValue(new Error("404"));
  await expect(askAtTimeUp(session(), quiz, "elearning")).resolves.toEqual({ kind: "submit" });
});

it("does not hold the hand-in for more than three seconds", async () => {
  vi.useFakeTimers();
  getAttemptTiming.mockReturnValue(new Promise(() => {}));
  const result = askAtTimeUp(session(), quiz, "elearning");
  await vi.advanceTimersByTimeAsync(3000);
  await expect(result).resolves.toEqual({ kind: "submit" });
  vi.useRealTimers();
});
