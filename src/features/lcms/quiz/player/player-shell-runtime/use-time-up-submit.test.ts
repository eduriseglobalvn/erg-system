import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useTimeUpSubmit, type UseTimeUpSubmitArgs } from "./use-time-up-submit";

const { askAtTimeUp, loadHandedIn, getAttemptTiming } = vi.hoisted(() => ({ askAtTimeUp: vi.fn(), loadHandedIn: vi.fn(), getAttemptTiming: vi.fn() }));
vi.mock("@/features/lcms/quiz/quiz-runtime/api/quiz-runtime-attempt-timing-api", () => ({ getAttemptTiming }));
vi.mock("./ask-at-time-up", () => ({ askAtTimeUp }));
vi.mock("@/features/lcms/quiz/player/player-shell-session", () => ({ loadHandedIn }));

vi.mock("@/features/lcms/quiz/quiz-runtime", () => ({
  createEmptyAttempt: vi.fn(),
  localQuizAttemptStore: { getSession: vi.fn(), markSubmitFailed: vi.fn(), saveSession: vi.fn() },
}));

function args(overrides: Partial<UseTimeUpSubmitArgs> = {}): UseTimeUpSubmitArgs {
  return {
    activeAttempt: null,
    activePackage: {} as never,
    activeSession: {} as never,
    attemptCompleted: false,
    attemptScope: { portal: "elearning", tenantId: "t" },
    isTestingMode: true,
    started: true,
    submitReadyAttempt: vi.fn().mockResolvedValue(undefined),
    submitting: false,
    timeUp: true,
    setLoadState: vi.fn(),
    setSubmitDialogMode: vi.fn(),
    setSubmitError: vi.fn(),
    setSubmitting: vi.fn(),
    setTimeUp: vi.fn(),
    ...overrides,
  };
}

describe("useTimeUpSubmit", () => {
  it("submits automatically once time is up in testing mode", () => {
    const a = args();
    renderHook(() => useTimeUpSubmit(a));
    expect(a.submitReadyAttempt).toHaveBeenCalledOnce();
    expect(a.setSubmitting).toHaveBeenCalledWith(true);
  });

  it.each([
    ["time not up", { timeUp: false }],
    ["already completed", { attemptCompleted: true }],
    ["already submitting", { submitting: true }],
    ["training mode", { isTestingMode: false }],
  ])("does not submit when %s", (_name, overrides) => {
    const a = args(overrides);
    renderHook(() => useTimeUpSubmit(a));
    expect(a.submitReadyAttempt).not.toHaveBeenCalled();
  });
});

describe("useTimeUpSubmit with the submit dialog open", () => {
  it("closes the dialog and submits exactly once when time runs out", () => {
    const a = args({ activeSession: { attemptId: "att-dlg" } as never });
    const { rerender } = renderHook((p: UseTimeUpSubmitArgs) => useTimeUpSubmit(p), { initialProps: a });
    expect(a.setSubmitDialogMode).toHaveBeenCalledWith(null);
    // The dialog (or the confirm key) is gone, so nothing else can submit; re-renders must not fire again.
    rerender({ ...a });
    rerender({ ...a, submitting: false });
    expect(a.submitReadyAttempt).toHaveBeenCalledOnce();
    expect(a.setSubmitDialogMode).toHaveBeenCalledTimes(1);
  });

  it("leaves the dialog alone when no auto-submit happens", () => {
    const a = args({ timeUp: false });
    renderHook(() => useTimeUpSubmit(a));
    expect(a.setSubmitDialogMode).not.toHaveBeenCalled();
  });
});

describe("useTimeUpSubmit idempotency and offline", () => {
  it("fires exactly once across re-renders for the same attempt", () => {
    const a = args({ activeSession: { attemptId: "att-1" } as never });
    const { rerender } = renderHook((p: UseTimeUpSubmitArgs) => useTimeUpSubmit(p), { initialProps: a });
    rerender({ ...a, submitting: false });
    rerender({ ...a, submitting: false });
    expect(a.submitReadyAttempt).toHaveBeenCalledOnce();
  });

  it("goes to waiting-network when submit fails offline, and retries on online", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const submitReadyAttempt = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
    const store = (await import("@/features/lcms/quiz/quiz-runtime")).localQuizAttemptStore as unknown as Record<string, ReturnType<typeof vi.fn>>;
    store.getSession.mockResolvedValue({ attemptId: "att-2" });
    store.markSubmitFailed.mockResolvedValue({ attemptId: "att-2" });
    const a = args({ activeSession: { attemptId: "att-2" } as never, submitReadyAttempt });
    const { result } = renderHook(() => useTimeUpSubmit(a));
    await waitFor(() => expect(result.current.phase).toBe("waiting-network"));
    window.dispatchEvent(new Event("online"));
    await waitFor(() => expect(submitReadyAttempt).toHaveBeenCalledTimes(2));
    vi.restoreAllMocks();
  });
});

describe("useTimeUpSubmit P0-13: network lost at time-up", () => {
  it("keeps answers, waits offline, then submits once on reconnect and returns to idle", async () => {
    const onLine = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const store = (await import("@/features/lcms/quiz/quiz-runtime")).localQuizAttemptStore as unknown as Record<string, ReturnType<typeof vi.fn>>;
    store.getSession.mockResolvedValue({ attemptId: "att-3" });
    store.markSubmitFailed.mockClear().mockResolvedValue({ attemptId: "att-3", status: "submit_failed" });
    const submitReadyAttempt = vi.fn().mockRejectedValueOnce(new Error("Failed to fetch")).mockResolvedValue(undefined);
    const a = args({ activeSession: { attemptId: "att-3" } as never, submitReadyAttempt });
    const { result } = renderHook(() => useTimeUpSubmit(a));

    await waitFor(() => expect(result.current.phase).toBe("waiting-network"));
    expect(store.markSubmitFailed).toHaveBeenCalledTimes(1);
    expect(a.setSubmitError).toHaveBeenCalledWith("Không kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại.");
    expect(submitReadyAttempt).toHaveBeenCalledTimes(1);

    onLine.mockReturnValue(true);
    window.dispatchEvent(new Event("online"));
    await waitFor(() => expect(submitReadyAttempt).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.phase).toBe("idle"));

    window.dispatchEvent(new Event("online"));
    expect(submitReadyAttempt).toHaveBeenCalledTimes(2);
    vi.restoreAllMocks();
  });

  it("reports failed (not waiting-network) when a submit fails while online", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    const store = (await import("@/features/lcms/quiz/quiz-runtime")).localQuizAttemptStore as unknown as Record<string, ReturnType<typeof vi.fn>>;
    store.getSession.mockResolvedValue({ attemptId: "att-4" });
    store.markSubmitFailed.mockResolvedValue({ attemptId: "att-4" });
    const a = args({ activeSession: { attemptId: "att-4" } as never, submitReadyAttempt: vi.fn().mockRejectedValue(new Error("500")) });
    const { result } = renderHook(() => useTimeUpSubmit(a));
    await waitFor(() => expect(result.current.phase).toBe("failed"));
    vi.restoreAllMocks();
  });
});

describe("useTimeUpSubmit asks the server before handing in by itself (#697)", () => {
  const session = (attemptId: string) => ({ attemptId, serverStarted: true, status: "in_progress", assignmentId: "a1" }) as never;

  it("takes a later end and goes on, and asks again only at that new end", async () => {
    const next = { attemptId: "ask-1", serverStarted: true, status: "in_progress", deadlineAt: "2030-01-01T00:00:00Z" };
    askAtTimeUp.mockReset().mockResolvedValue({ kind: "later", session: next });
    const a = args({ activeSession: session("ask-1") });
    const { rerender } = renderHook((p: UseTimeUpSubmitArgs) => useTimeUpSubmit(p), { initialProps: a });
    await waitFor(() => expect(a.setTimeUp).toHaveBeenCalledWith(false));
    expect(a.submitReadyAttempt).not.toHaveBeenCalled();
    expect(a.setLoadState).toHaveBeenCalled();

    // The same end reaching zero again is handed in without another question.
    rerender({ ...a, timeUp: false });
    rerender({ ...a });
    await waitFor(() => expect(a.submitReadyAttempt).toHaveBeenCalledOnce());
    expect(askAtTimeUp).toHaveBeenCalledTimes(1);
  });

  it("adds the new time to what the device has stored, not to an older copy on screen", async () => {
    const store = (await import("@/features/lcms/quiz/quiz-runtime")).localQuizAttemptStore as unknown as Record<string, ReturnType<typeof vi.fn>>;
    store.getSession.mockResolvedValue({ attemptId: "ask-5", answers: { q1: "stored" } });
    askAtTimeUp.mockReset().mockResolvedValue({ kind: "later", session: { attemptId: "ask-5", answers: {}, deadlineAt: "2030-01-01T00:00:00Z", laterDurationMinutes: 90, serverClockOffsetMs: 5 } });
    const a = args({ activeSession: session("ask-5") });
    renderHook(() => useTimeUpSubmit(a));
    await waitFor(() => expect(a.setTimeUp).toHaveBeenCalledWith(false));
    expect(store.saveSession).toHaveBeenLastCalledWith({ attemptId: "ask-5", answers: { q1: "stored" }, deadlineAt: "2030-01-01T00:00:00Z", laterDurationMinutes: 90, serverClockOffsetMs: 5, status: "in_progress" });
  });

  it("hands in when the server says so", async () => {
    askAtTimeUp.mockReset().mockResolvedValue({ kind: "submit" });
    const a = args({ activeSession: session("ask-2") });
    renderHook(() => useTimeUpSubmit(a));
    await waitFor(() => expect(a.submitReadyAttempt).toHaveBeenCalledOnce());
  });

  it("sends the answers on the machine even when the server has closed the attempt, also after an offline wait", async () => {
    const real = await vi.importActual<typeof import("./ask-at-time-up")>("./ask-at-time-up");
    askAtTimeUp.mockReset().mockImplementation(real.askAtTimeUp);
    getAttemptTiming.mockReset().mockRejectedValueOnce(new Error("Failed to fetch")).mockResolvedValue({ status: "graded" });
    loadHandedIn.mockResolvedValue({ status: "ready", session: { attemptId: "ask-3" } });
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const store = (await import("@/features/lcms/quiz/quiz-runtime")).localQuizAttemptStore as unknown as Record<string, ReturnType<typeof vi.fn>>;
    store.getSession.mockResolvedValue({ attemptId: "ask-3" });
    store.markSubmitFailed.mockResolvedValue({ attemptId: "ask-3", status: "submit_failed" });
    const a = args({ activePackage: { quiz: { settings: { mode: "testing" } } } as never, activeSession: session("ask-3"), submitReadyAttempt: vi.fn().mockRejectedValueOnce(new Error("Failed to fetch")).mockResolvedValue(undefined) });
    const { result } = renderHook(() => useTimeUpSubmit(a));
    await waitFor(() => expect(result.current.phase).toBe("waiting-network"));

    window.dispatchEvent(new Event("online"));
    await waitFor(() => expect(a.submitReadyAttempt).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.phase).toBe("idle"));
    vi.restoreAllMocks();
  });

  it.each([["failed", true], ["waiting-network", false]] as const)("drops the cover of phase %s when more time arrives, and hands in again at the new end", async (phase, online) => {
    askAtTimeUp.mockReset().mockResolvedValue({ kind: "submit" });
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(online);
    const store = (await import("@/features/lcms/quiz/quiz-runtime")).localQuizAttemptStore as unknown as Record<string, ReturnType<typeof vi.fn>>;
    store.getSession.mockResolvedValue({ attemptId: phase });
    store.markSubmitFailed.mockResolvedValue({ attemptId: phase, status: "submit_failed" });
    const a = args({ activeSession: session(phase), submitReadyAttempt: vi.fn().mockRejectedValueOnce(new Error("500")).mockResolvedValue(undefined) });
    const { result, rerender } = renderHook((p: UseTimeUpSubmitArgs) => useTimeUpSubmit(p), { initialProps: a });
    await waitFor(() => expect(result.current.phase).toBe(phase));

    rerender({ ...a, timeUp: false });
    expect(result.current.phase).toBe("idle");
    expect(a.setSubmitError).toHaveBeenLastCalledWith(null);

    rerender({ ...a });
    await waitFor(() => expect(a.submitReadyAttempt).toHaveBeenCalledTimes(2));
    vi.restoreAllMocks();
  });

  it("leaves another attempt's screen alone when the later time arrives after a switch", async () => {
    askAtTimeUp.mockReset().mockResolvedValue({ kind: "later", session: { attemptId: "ask-6" } });
    const a = args({ activeSession: session("ask-6") });
    renderHook(() => useTimeUpSubmit(a));
    await waitFor(() => expect(a.setTimeUp).toHaveBeenCalledWith(false));
    const update = vi.mocked(a.setLoadState).mock.calls.at(-1)![0] as (state: unknown) => unknown;
    const other = { status: "ready", session: { attemptId: "other" } };
    expect(update(other)).toBe(other);
  });

  it("asks again before the delayed hand-in when the network returns, and goes on if time was added", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const store = (await import("@/features/lcms/quiz/quiz-runtime")).localQuizAttemptStore as unknown as Record<string, ReturnType<typeof vi.fn>>;
    store.getSession.mockResolvedValue({ attemptId: "ask-4" });
    store.markSubmitFailed.mockResolvedValue({ attemptId: "ask-4", status: "submit_failed" });
    store.saveSession.mockClear();
    askAtTimeUp.mockReset()
      .mockResolvedValueOnce({ kind: "submit" })
      .mockResolvedValueOnce({ kind: "later", session: { attemptId: "ask-4", status: "submit_failed" } });
    const a = args({ activeSession: session("ask-4"), submitReadyAttempt: vi.fn().mockRejectedValue(new Error("Failed to fetch")) });
    const { result } = renderHook(() => useTimeUpSubmit(a));
    await waitFor(() => expect(result.current.phase).toBe("waiting-network"));

    window.dispatchEvent(new Event("online"));
    await waitFor(() => expect(a.setTimeUp).toHaveBeenCalledWith(false));
    expect(a.submitReadyAttempt).toHaveBeenCalledOnce();
    expect(store.saveSession).toHaveBeenLastCalledWith(expect.objectContaining({ attemptId: "ask-4", status: "in_progress" }));
    expect(a.setSubmitting).toHaveBeenLastCalledWith(false);
    expect(result.current.phase).toBe("idle");
    vi.restoreAllMocks();
  });
});
