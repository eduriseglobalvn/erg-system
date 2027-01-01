import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { expect, it, vi } from "vitest";

import { usePlayerRuntime } from "./use-player-runtime";

const { saveTiming, derived } = vi.hoisted(() => ({ saveTiming: vi.fn(), derived: vi.fn((_args: { saveSession: (session: unknown) => unknown }) => ({ questions: [] })) }));
vi.mock("@/components/quiz/player-shell-runtime/use-player-derived-state", () => ({ usePlayerDerivedState: derived }));
vi.mock("@/features/lcms/quiz/quiz-runtime", () => ({
  localQuizAttemptStore: { saveTiming },
  useQuizPackageQuery: () => ({}),
  useSaveAttemptAnswerMutation: () => ({}),
  useSaveAttemptDraftMutation: () => ({}),
  useSyncAttemptMutation: () => ({}),
}));
vi.mock("@/features/lcms/quiz/player/player-shell-runtime/use-player-actions", () => ({ usePlayerActions: () => ({}) }));
vi.mock("@/components/quiz/player-shell-runtime/use-player-keyboard", () => ({ usePlayerKeyboard: () => {} }));
vi.mock("@/features/lcms/quiz/player/player-shell-runtime/use-player-load-effect", () => ({ usePlayerLoadEffect: () => {} }));
vi.mock("@/features/lcms/quiz/player/player-shell-runtime/use-player-sync-effects", () => ({ usePlayerSyncEffects: () => {} }));
vi.mock("@/features/lcms/quiz/player/player-shell-runtime/use-time-up-submit", () => ({ useTimeUpSubmit: () => ({}) }));
vi.mock("@/components/quiz/player-shell-runtime/use-training-advance-effects", () => ({ useTrainingAdvanceEffects: () => {} }));

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/hooks/use-offline-shell-status", () => ({ useOfflineShellStatus: () => ({}) }));

// #697: a pushed change of time is kept on the device, so it survives a reload without network.
it("hands the derived state a save that writes only the time to the attempt store", () => {
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client: new QueryClient() }, children);
  renderHook(() => usePlayerRuntime({ assignmentId: "a1", quizId: "q1" }), { wrapper });

  derived.mock.calls.at(-1)![0].saveSession({ attemptId: "att-1" });

  expect(saveTiming).toHaveBeenCalledWith({ attemptId: "att-1" });
});
