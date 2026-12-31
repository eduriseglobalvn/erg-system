import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { QuizRankResult, QuizSelfPracticeXpNote, isSelfPracticeRun, quizRankTarget } from "./quiz-rank-xp";

const api = vi.hoisted(() => ({ changes: vi.fn(), rank: vi.fn() }));
vi.mock("@/features/elearning/student-tier/api/student-tier-api", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadAssignmentRankChanges: api.changes,
  loadMyRank: api.rank,
}));

const change = (id: string, at: string, delta: number) => ({ id, at, delta, reasons: [{ reason: "ACCURACY", delta }] });
const first = change("first", "2026-12-16T08:00:00+07:00", 73);

function show() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <QuizRankResult target={{ accountId: "u1", assignmentId: "a1" }} startedAt="2026-12-16T02:00:00Z" />
    </QueryClientProvider>,
  );
}

describe("who sees rank XP in the player (#538)", () => {
  const run = (assignmentId: string, scope: object) =>
    ({ activeSession: { assignmentId, quizId: "q1" }, attemptScope: { accountId: "u1", tenantId: "t", ...scope } }) as unknown as Parameters<typeof quizRankTarget>[0];

  it("shows it to a student signed in on either login page", () => {
    expect(quizRankTarget(run("a1", { portal: "elearning" }), false)).toEqual({ accountId: "u1", assignmentId: "a1" });
    expect(quizRankTarget(run("a1", { learner: true, portal: "lms" }), false)).toEqual({ accountId: "u1", assignmentId: "a1" });
    expect(isSelfPracticeRun(run("q1", { learner: true, portal: "lms" }), false)).toBe(true);
  });

  it("hides it from a teacher trying the quiz and from an offline package", () => {
    expect(quizRankTarget(run("a1", { learner: false, portal: "lms" }), false)).toBeNull();
    expect(isSelfPracticeRun(run("q1", { learner: false, portal: "lms" }), false)).toBe(false);
    expect(quizRankTarget(run("a1", { learner: true, portal: "lms" }), true)).toBeNull();
  });
});

describe("QuizRankResult", () => {
  beforeEach(() => {
    api.changes.mockReset();
    api.rank.mockReset().mockResolvedValue({ tierKey: "dong", division: 2, lp: 45, challenger: false, inSeries: false });
  });

  it("does not show an earlier hand-in's XP as earned by a redo that earned none", async () => {
    api.changes.mockResolvedValue([first]);
    show();
    expect(await screen.findByText(/Làm lại chỉ được cộng phần cao hơn lần tốt nhất/)).toBeInTheDocument();
    expect(screen.queryByText("+73 XP")).not.toBeInTheDocument();
  });

  it("shows only this hand-in's XP and reloads the rank once it is written", async () => {
    api.changes.mockResolvedValueOnce([first]).mockResolvedValue([change("redo", "2026-12-16T09:10:00+07:00", 66), first]);
    show();
    expect(await screen.findByText("+66 XP", undefined, { timeout: 5_000 })).toBeInTheDocument();
    await waitFor(() => expect(api.rank).toHaveBeenCalledTimes(2));
  }, 10_000);
});

describe("QuizSelfPracticeXpNote", () => {
  it("looks up this run's row and never polls the rank (erg-system#653)", async () => {
    api.rank.mockReset();
    api.changes.mockReset().mockResolvedValueOnce([]).mockResolvedValue([change("run", "2026-12-16T09:10:00+07:00", 12)]);
    const client = new QueryClient();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    render(<QueryClientProvider client={client}><QuizSelfPracticeXpNote accountId="u1" attemptId="run-1" /></QueryClientProvider>);
    expect(await screen.findByText("Lượt tự ôn này được +12 XP", undefined, { timeout: 5_000 })).toBeInTheDocument();
    expect(api.changes.mock.calls.map(([id]) => id)).toEqual(["run-1", "run-1"]);
    expect(api.rank).not.toHaveBeenCalled();
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["student-rank", "u1", "mine"] });
  }, 10_000);

  it("marks rank and PET old when the pupil leaves before the XP is written", async () => {
    api.changes.mockReset().mockResolvedValue([]);
    const client = new QueryClient();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const view = render(<QueryClientProvider client={client}><QuizSelfPracticeXpNote accountId="u1" attemptId="run-1" /></QueryClientProvider>);
    await waitFor(() => expect(api.changes).toHaveBeenCalled());
    expect(invalidate).not.toHaveBeenCalled();
    view.unmount();
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["student-rank"] });
  });
});
