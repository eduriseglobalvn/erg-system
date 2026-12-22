import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { QuizRankResult } from "./quiz-rank-xp";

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
