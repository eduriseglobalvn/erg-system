import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { PlayerLoadState } from "@/components/quiz/player-shell-runtime-model";
import { usePlayerDerivedState } from "@/components/quiz/player-shell-runtime/use-player-derived-state";
import type { LocalQuizAttemptSession } from "@/domain/quiz/quiz-runtime-types";
import type { Attempt, QuizPackage } from "@/domain/quiz/types";
import type { RealtimeFrame } from "@/lib/realtime/realtime-client";

const topics: { topic: string | null; onFrame: (frame: RealtimeFrame) => void }[] = [];
vi.mock("@/lib/api-client", () => ({ hasApiBase: () => true }));
vi.mock("@/lib/realtime/use-realtime-topic", () => ({
  useRealtimeTopic: (topic: string | null, onFrame: (frame: RealtimeFrame) => void) => { topics.push({ topic, onFrame }); },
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
});
