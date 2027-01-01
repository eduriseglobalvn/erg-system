import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { PlayerLoadState } from "@/components/quiz/player-shell-runtime-model";
import { usePlayerDerivedState } from "@/components/quiz/player-shell-runtime/use-player-derived-state";
import type { LocalQuizAttemptSession } from "@/domain/quiz/quiz-runtime-types";
import type { Attempt, QuizPackage } from "@/domain/quiz/types";
import type { RealtimeFrame } from "@/lib/realtime/realtime-client";

const topics: { topic: string | null; onFrame: (frame: RealtimeFrame) => void; subscribeData?: () => unknown }[] = [];
const send = vi.fn(() => true);
const toastError = vi.hoisted(() => vi.fn());
vi.mock("sonner", () => ({ toast: { error: toastError } }));
vi.mock("@/lib/api-client", () => ({ hasApiBase: () => true }));
vi.mock("@/lib/realtime/use-realtime-topic", () => ({
  useRealtimeTopic: (topic: string | null, onFrame: (frame: RealtimeFrame) => void, options?: { subscribeData?: () => unknown }) => {
    topics.push({ topic, onFrame, subscribeData: options?.subscribeData });
    return { send, status: "open" };
  },
}));

const START = Date.parse("2026-11-04T10:00:00.000Z");
const question = { id: "q1", kind: "single_choice", title: "Q", points: 1, feedback: { correct: "", incorrect: "", partial: "" } };

function practice(): PlayerLoadState {
  return {
    status: "ready",
    attempt: { answers: {}, submittedCount: 0 } as unknown as Attempt,
    quizPackage: { quiz: { settings: { mode: "training", timeLimitMinutes: 0 }, sections: [{ id: "s", title: "S", questions: [question] }] } } as unknown as QuizPackage,
    restored: false,
    session: {
      attemptId: "att-1", serverStarted: true, durationMinutes: 10, serverClockOffsetMs: 0,
      serverStartedAt: new Date(START).toISOString(), deadlineAt: new Date(START + 600_000).toISOString(),
    } as LocalQuizAttemptSession,
  };
}

const MIN = 60_000;
const at = (minutes: number) => new Date(START + minutes * MIN).toISOString();

/** A running attempt: the quiz's own limit (0 = none), testing or practice, and the assignment's minutes at start. */
function running(mode: "testing" | "training", quizMinutes: number, ownMinutes: number | undefined, deadlineAt: string | undefined) {
  const state = practice() as Extract<PlayerLoadState, { status: "ready" }>;
  state.quizPackage.quiz.settings = { ...state.quizPackage.quiz.settings, mode, timeLimitMinutes: quizMinutes };
  state.session = { ...state.session, durationMinutes: ownMinutes, deadlineAt };
  return state;
}

function clock(loadState: PlayerLoadState) {
  const { result } = renderHook(() => usePlayerDerivedState({ currentIndex: 0, drafts: {}, loadState, reviewingSubmittedAttempt: false, timeUp: false }));
  const frame = (type: string, data: object) => act(() => topics.at(-1)!.onFrame({ topic: "attempt:att-1", type, data }));
  const timing = (deadlineAt: string | null, durationMinutes: number | null) => frame("timing", { deadlineAt, durationMinutes });
  return { result, frame, timing, minutesLeftAtStart: () => (result.current.deadlineAt === null ? null : (result.current.deadlineAt - START) / MIN) };
}

describe("usePlayerDerivedState pushed time (#697)", () => {
  it("60 to 90 minutes moves the running clock; with no channel it stays as it started", () => {
    const c = clock(running("testing", 10, 60, at(60)));
    expect(topics.at(-1)!.topic).toBe("attempt:att-1");
    expect(c.minutesLeftAtStart()).toBe(60);
    c.timing(at(90), 90);
    expect(c.minutesLeftAtStart()).toBe(90);
  });

  it.each([null, 0])("45 minutes to none (%j) on a quiz with its own limit goes back to the quiz's clock", (none) => {
    const c = clock(running("testing", 10, 45, at(45)));
    c.timing(at(1440), none);
    expect(c.minutesLeftAtStart()).toBe(10);
  });

  it("none to 45 takes the assignment's minutes over the quiz's", () => {
    const c = clock(running("testing", 10, undefined, at(1440)));
    expect(c.minutesLeftAtStart()).toBe(10);
    // The server never pushes less than the attempt started with, here the due date: the minutes come as their own field.
    c.timing(at(1440), 45);
    expect(c.minutesLeftAtStart()).toBe(45);
    // Lowered again: never below the quiz's clock it started with.
    c.timing(at(1440), 5);
    expect(c.minutesLeftAtStart()).toBe(10);
    // The due date still ends it when it comes before the quiz's limit.
    c.timing(at(5), null);
    expect(c.minutesLeftAtStart()).toBe(5);
  });

  it("practice follows its minutes, and without them only the due date, never the quiz's limit", () => {
    const c = clock(running("training", 10, 30, at(30)));
    c.timing(at(45), 45);
    expect(c.minutesLeftAtStart()).toBe(45);
    c.timing(at(1440), null);
    expect(c.minutesLeftAtStart()).toBe(1440);
  });

  it("an attempt that started with no clock at all gets none from minutes set afterwards", () => {
    const c = clock(running("training", 10, undefined, at(1440)));
    c.timing(at(1440), 45);
    expect(c.minutesLeftAtStart()).toBe(1440);
  });

  it("no limit anywhere: no clock; a test keeps the quiz's", () => {
    const untimed = clock(running("training", 0, 10, at(10)));
    untimed.timing(null, null);
    expect(untimed.result.current.deadlineAt).toBeNull();
    expect(untimed.result.current.attemptExpired).toBe(false);
    const test = clock(running("testing", 10, undefined, undefined));
    test.timing(null, null);
    expect(test.minutesLeftAtStart()).toBe(10);
  });

  it("ignores the old deadline frame, which carries no minutes", () => {
    const c = clock(running("testing", 10, undefined, at(1440)));
    c.frame("deadline", { deadlineAt: at(1440) });
    expect(c.minutesLeftAtStart()).toBe(10);
  });

  it("reports presence (question index, tab hidden) on subscribe, question change and tab switch", () => {
    send.mockClear();
    const loadState = practice();
    const { rerender } = renderHook(({ index }) => usePlayerDerivedState({ currentIndex: index, drafts: {}, loadState, reviewingSubmittedAttempt: false, timeUp: false }), { initialProps: { index: 0 } });
    expect(topics.at(-1)!.subscribeData?.()).toEqual({ index: 0, question: "q1", hidden: false, openId: expect.any(String), device: expect.any(String) });
    expect(send).toHaveBeenLastCalledWith("presence", { index: 0, question: "q1", hidden: false });

    rerender({ index: 1 });
    expect(send).toHaveBeenLastCalledWith("presence", expect.objectContaining({ index: 1, hidden: false }));

    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(send).toHaveBeenLastCalledWith("presence", expect.objectContaining({ index: 1, hidden: true }));
    visibility.mockRestore();
  });

  it("tells the student when the attempt was taken over on another device", () => {
    renderHook(() => usePlayerDerivedState({ currentIndex: 0, drafts: {}, loadState: practice(), reviewingSubmittedAttempt: false, timeUp: false }));
    act(() => topics.at(-1)!.onFrame({ topic: "attempt:att-1", type: "taken_over", data: { message: "Bài này vừa được mở trên một thiết bị khác" } }));
    expect(toastError).toHaveBeenCalledWith("Bài này vừa được mở trên một thiết bị khác", expect.objectContaining({ id: "attempt-taken-over" }));
  });
});
