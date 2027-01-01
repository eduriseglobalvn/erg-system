import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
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
const store = vi.hoisted(() => ({ getSession: vi.fn(), saveSession: vi.fn(async () => {}) }));
vi.mock("@/features/lcms/quiz/quiz-runtime/api/local-quiz-attempt-store", () => ({ localQuizAttemptStore: store }));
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

function clock(initial: PlayerLoadState) {
  store.saveSession.mockClear();
  store.getSession.mockResolvedValue((initial as Extract<PlayerLoadState, { status: "ready" }>).session);
  const { result } = renderHook(() => {
    const [loadState, setLoadState] = useState(initial);
    return usePlayerDerivedState({ currentIndex: 0, drafts: {}, loadState, setLoadState, reviewingSubmittedAttempt: false, timeUp: false });
  });
  const frame = (type: string, data: object) => act(async () => { topics.at(-1)!.onFrame({ topic: "attempt:att-1", type, data }); });
  const timing = (deadlineAt: string | null, durationMinutes: number | null) => frame("timing", { deadlineAt, durationMinutes });
  return { result, frame, timing, minutes: () => (result.current.deadlineAt === null ? null : (result.current.deadlineAt - START) / MIN) };
}

// The server pushes its own deadline: never earlier than at the start; a due date (1440) when the assignment has no minutes.
describe("usePlayerDerivedState pushed time (#697)", () => {
  it("60 to 90 moves the running clock; down to 10 gives the starting 60 back", async () => {
    const c = clock(running("testing", 10, 60, at(60)));
    expect(topics.at(-1)!.topic).toBe("attempt:att-1");
    expect(c.minutes()).toBe(60);
    await c.timing(at(90), 90);
    expect(c.minutes()).toBe(90);
    await c.timing(at(60), 10);
    expect(c.minutes()).toBe(60);
  });

  it.each([null, 0])("45 to none (%j) on a 10-minute quiz keeps 45, with or without a due date", async (none) => {
    const c = clock(running("testing", 10, 45, at(45)));
    await c.timing(at(1440), none);
    expect(c.minutes()).toBe(45);
    await c.timing(null, none);
    expect(c.minutes()).toBe(45);
  });

  it("none to 45 counts from the start; lowered again it never goes under the quiz's clock", async () => {
    const c = clock(running("testing", 15, undefined, at(1440)));
    expect(c.minutes()).toBe(15);
    await c.timing(at(1440), 45);
    expect(c.minutes()).toBe(45);
    await c.timing(at(1440), 5);
    expect(c.minutes()).toBe(15);
  });

  it("the teacher ending the assignment ends the clock at once", async () => {
    const c = clock(running("testing", 10, 45, at(45)));
    await c.timing(at(3), 45);
    expect(c.minutes()).toBe(3);
  });

  it("practice with minutes follows them and never goes under the starting ones", async () => {
    const c = clock(running("training", 10, 30, at(30)));
    await c.timing(at(45), 45);
    expect(c.minutes()).toBe(45);
    await c.timing(at(1440), null);
    expect(c.minutes()).toBe(30);
  });

  it.each([0, 10])("practice that had no clock (quiz %j min) keeps having none", async (quizMinutes) => {
    const c = clock(running("training", quizMinutes, undefined, at(1440)));
    await c.timing(at(1440), 45);
    expect(c.minutes()).toBeNull();
    expect(c.result.current.attemptExpired).toBe(false);
  });

  it("a test that started with no limit gets none later, only the due date", async () => {
    const c = clock(running("testing", 0, undefined, at(1440)));
    await c.timing(at(1440), 45);
    expect(c.minutes()).toBe(1440);
    await c.timing(at(5), 45);
    expect(c.minutes()).toBe(5);
    await c.timing(null, null);
    expect(c.minutes()).toBeNull();
  });

  it("writes nothing when a frame repeats what the session has", async () => {
    const c = clock(running("testing", 10, 60, at(60)));
    await c.timing(at(90), 90);
    await c.timing(at(90), 90);
    expect(store.saveSession).toHaveBeenCalledTimes(1);
  });

  it("keeps what was pushed on the device, so a reload before the socket connects still has it", async () => {
    const c = clock(running("testing", 15, undefined, at(1440)));
    await c.timing(at(1440), 45);
    expect(store.saveSession).toHaveBeenLastCalledWith(expect.objectContaining({ laterDurationMinutes: 45, deadlineAt: at(1440) }));
    const reloaded = running("testing", 15, undefined, at(1440));
    reloaded.session = { ...reloaded.session, laterDurationMinutes: 45 };
    expect(clock(reloaded).minutes()).toBe(45);
  });

  it("ignores the old deadline frame, which carries no minutes", async () => {
    const c = clock(running("testing", 10, undefined, at(1440)));
    await c.frame("deadline", { deadlineAt: at(1440) });
    expect(c.minutes()).toBe(10);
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

  it("warns once when the attempt is taken over, in the approved words, and can be closed", () => {
    toastError.mockClear();
    clock(practice());
    const takenOver = () => act(() => topics.at(-1)!.onFrame({ topic: "attempt:att-1", type: "taken_over", data: {} }));
    takenOver();
    expect(toastError).toHaveBeenCalledWith(
      "Bài này vừa được mở trên một thiết bị khác. Em chỉ nên làm tiếp trên một máy, nộp ở máy nào thì tính bài ở máy đó. Giáo viên sẽ thấy cảnh báo làm hộ.",
      expect.objectContaining({ id: "attempt-taken-over", closeButton: true, duration: Infinity }),
    );
    // Closed, it must not come back by itself.
    takenOver();
    expect(toastError).toHaveBeenCalledTimes(1);
  });
});
