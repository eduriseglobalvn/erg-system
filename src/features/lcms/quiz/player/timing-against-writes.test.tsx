import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, useState } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";

import type { PlayerLoadState } from "@/components/quiz/player-shell-runtime-model";
import { usePlayerDerivedState } from "@/components/quiz/player-shell-runtime/use-player-derived-state";
import { localQuizAttemptStore } from "@/features/lcms/quiz/quiz-runtime";
import type { LocalQuizAttemptSession } from "@/domain/quiz/quiz-runtime-types";
import { usePlayerReadyHandlers, type PlayerReady } from "./use-player-ready-handlers";
import type { PlayerRuntime } from "./use-player-runtime";

// #697: a pushed change of time against the student's own writes. The real store and useRealtimeTopic; only the socket is fake.
const socket = vi.hoisted(() => ({ onFrame: (_frame: unknown) => {} }));
vi.mock("@/lib/api-client", async (original) => ({ ...(await original<object>()), hasApiBase: () => true }));
vi.mock("@/lib/realtime/realtime-client", () => ({
  realtimeClient: () => ({ subscribe: (_topic: string, handlers: { onFrame: (frame: unknown) => void }) => { socket.onFrame = handlers.onFrame; return { send: () => true, unsubscribe() {} }; } }),
}));
afterEach(() => vi.unstubAllGlobals());

type Ready = Extract<PlayerLoadState, { status: "ready" }>;
const scope = { accountId: "u", tenantId: "t", portal: "elearning" as const };
let attempts = 0;

/** A running attempt, already stored on the device. */
async function running(status: LocalQuizAttemptSession["status"] = "in_progress") {
  const id = `a${++attempts}`;
  const session = {
    ...scope, assignmentId: id, quizId: "qz", attemptId: id, status, serverStarted: true, answers: {}, bookmarkedQuestionIds: [], clientEvents: [],
    deadlineAt: "2027-01-01T10:10:00Z",
  } as unknown as LocalQuizAttemptSession;
  await localQuizAttemptStore.saveSession(session);
  const initial = { status: "ready", attempt: { answers: {}, submittedCount: 0 }, quizPackage: { quiz: { settings: { mode: "testing", timeLimitMinutes: 10 }, sections: [] } } } as unknown as Ready;
  return { session, initial: { ...initial, session }, stored: () => localQuizAttemptStore.getSession(id, "qz", scope) };
}

function usePlayer(initial: Ready) {
  const [loadState, setLoadState] = useState<PlayerLoadState>(initial);
  usePlayerDerivedState({ currentIndex: 0, drafts: {}, loadState, reviewingSubmittedAttempt: false, saveSession: (next) => localQuizAttemptStore.saveTiming(next), setLoadState, timeUp: false });
  return { loadState: loadState as Ready, setLoadState };
}

const push = () => socket.onFrame({ type: "timing", data: { deadlineAt: "2027-01-01T11:00:00Z", durationMinutes: 60 } });
const pushed = { deadlineAt: "2027-01-01T11:00:00Z", laterDurationMinutes: 60 };

// A guard, not proof of the fix: a click flushes the render before the next frame, so this passes without it too.
it("guard: an answer chosen by a click stays on the device when the time changes right after", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", false);
  const { initial, stored } = await running();
  const Harness = () => {
    const { loadState, setLoadState } = usePlayer(initial);
    // Like handleDraftChange: the state first, then the device.
    const choose = () => {
      const next = { ...loadState.session, answers: { q1: { optionId: "B" } } } as unknown as LocalQuizAttemptSession;
      setLoadState({ ...loadState, session: next });
      void localQuizAttemptStore.saveSession(next);
    };
    return createElement("button", { onClick: choose }, "B");
  };
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  root.render(createElement(Harness));
  await waitFor(() => expect(host.querySelector("button")).toBeTruthy());
  await new Promise((resolve) => setTimeout(resolve, 20));
  host.querySelector("button")!.click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  push();
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(await stored()).toMatchObject({ answers: { q1: { optionId: "B" } }, ...pushed });
  root.unmount();
  host.remove();
});

it("a time pushed while a mark is being written loses neither the mark nor the time", async () => {
  const { initial, stored } = await running();
  const hook = renderHook(() => {
    const player = usePlayer(initial);
    const rt = { attemptsExhausted: false, isTrainingMode: false, setLoadState: player.setLoadState } as unknown as PlayerRuntime;
    const ready = { ...player.loadState, question: { id: "q1" } } as unknown as PlayerReady;
    return { ...player, ...usePlayerReadyHandlers(rt, ready) };
  });
  await act(async () => {
    const marking = hook.result.current.handleToggleBookmark();
    push();
    await marking;
  });
  await waitFor(async () => expect(await stored()).toMatchObject({ bookmarkedQuestionIds: ["q1"], ...pushed }));
  expect(hook.result.current.loadState.session).toMatchObject({ bookmarkedQuestionIds: ["q1"], ...pushed });
});

it("a time pushed while the hand-in is being written does not put the attempt back", async () => {
  const { session, initial, stored } = await running("submitting");
  renderHook(() => usePlayer(initial));
  await act(async () => {
    const handedIn = localQuizAttemptStore.markSubmitted(session, "2027-01-01T10:05:00Z");
    push();
    await handedIn;
  });
  await waitFor(async () => expect(await stored()).toMatchObject({ status: "submitted", submittedAt: "2027-01-01T10:05:00Z", ...pushed }));
});

it("writes no time for an attempt that is not the stored one", async () => {
  const { session, stored } = await running();
  await localQuizAttemptStore.saveTiming({ ...session, attemptId: "old", ...pushed });
  expect(await stored()).toMatchObject({ attemptId: session.attemptId, deadlineAt: session.deadlineAt });
});
