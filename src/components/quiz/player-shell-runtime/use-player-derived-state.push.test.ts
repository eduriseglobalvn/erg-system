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

describe("usePlayerDerivedState pushed deadline", () => {
  it("follows attempt:<id> and applies a longer or removed limit at once", () => {
    const { result } = renderHook(() => usePlayerDerivedState({ currentIndex: 0, drafts: {}, loadState: practice(), reviewingSubmittedAttempt: false, timeUp: false }));
    expect(result.current.deadlineAt).toBe(START + 600_000);
    const latest = () => topics.at(-1)!;
    expect(latest().topic).toBe("attempt:att-1");

    act(() => latest().onFrame({ topic: "attempt:att-1", type: "deadline", data: { deadlineAt: new Date(START + 900_000).toISOString() } }));
    expect(result.current.deadlineAt).toBe(START + 900_000);

    act(() => latest().onFrame({ topic: "attempt:att-1", type: "deadline", data: { deadlineAt: null } }));
    expect(result.current.deadlineAt).toBeNull();
    expect(result.current.attemptExpired).toBe(false);
  });

  it("a pushed due date does not replace the quiz's own clock when the assignment sets no minutes (#697)", () => {
    const loadState = practice() as Extract<PlayerLoadState, { status: "ready" }>;
    loadState.quizPackage.quiz.settings = { ...loadState.quizPackage.quiz.settings, mode: "testing", timeLimitMinutes: 10 };
    loadState.session = { ...loadState.session, durationMinutes: undefined, deadlineAt: new Date(START + 86_400_000).toISOString() };
    const { result } = renderHook(() => usePlayerDerivedState({ currentIndex: 0, drafts: {}, loadState, reviewingSubmittedAttempt: false, timeUp: false }));
    const push = (data: object) => act(() => topics.at(-1)!.onFrame({ topic: "attempt:att-1", type: "deadline", data }));
    expect(result.current.deadlineAt).toBe(START + 600_000);

    push({ deadlineAt: new Date(START + 86_400_000).toISOString(), durationMinutes: null });
    expect(result.current.deadlineAt).toBe(START + 600_000);

    // The teacher gives it 30 minutes of its own: those win over the quiz's 10.
    push({ deadlineAt: new Date(START + 1_800_000).toISOString(), durationMinutes: 30 });
    expect(result.current.deadlineAt).toBe(START + 1_800_000);

    // A due date earlier than the quiz's clock still ends the attempt.
    push({ deadlineAt: new Date(START + 300_000).toISOString(), durationMinutes: 0 });
    expect(result.current.deadlineAt).toBe(START + 300_000);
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
