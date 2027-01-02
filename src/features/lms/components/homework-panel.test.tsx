import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import type { AssignmentRun } from "@/domain/school/classroom-types";
import { HomeworkPanel } from "./homework-panel";
import { getRunStatus } from "./run-status";

const mutate = vi.hoisted(() => vi.fn());
vi.mock("@/features/lms/api/lms-assignment-command-query", async (original) => ({ ...(await original<object>()), useUpdateLmsAssignmentMutation: () => ({ isPending: false, mutate }) }));

const loadProgress = vi.hoisted(() => vi.fn());
vi.mock("@/features/lms/api/lms-assignment-progress-api", () => ({ loadLmsAssignmentProgressWorkspace: loadProgress }));
vi.mock("@/lib/api-client", async (original) => ({ ...(await original<object>()), hasApiBase: () => true }));

const HOUR = 3_600_000;
const fromNow = (hours: number) => new Date(Date.now() + hours * HOUR).toISOString();
const run = (id: string, over: Partial<AssignmentRun> = {}) =>
  ({ id, title: `Bài ${id}`, subjectLabel: "", targetLevel: "6A1", completionRate: 50, recipientCount: 40, submittedCount: 20, inProgressCount: 0, needsReviewCount: 0, dueLabel: "", startAt: fromNow(-48), dueAt: fromNow(24), ...over }) as AssignmentRun;

const onViewProgress = vi.fn();
const show = (runs: AssignmentRun[]) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <HomeworkPanel onAssign={vi.fn()} onViewProgress={onViewProgress} runs={runs} />
  </QueryClientProvider>,
);
const titles = (section: string) =>
  within(screen.getByRole("region", { name: section })).getAllByRole("listitem").map((row) => within(row).getByText(/^Bài /).textContent);

beforeEach(() => {
  mutate.mockReset();
  loadProgress.mockReset().mockResolvedValue({ summary: { inProgressCount: 3 } });
  onViewProgress.mockReset();
});

it("expires a run at its deadline, but not one everybody finished or one without a deadline", () => {
  const now = Date.parse("2026-12-28T11:37:00+07:00");
  expect(getRunStatus(run("a", { dueAt: "2026-12-28T08:59:00+07:00" }), now)).toBe("expired");
  expect(getRunStatus(run("b", { dueAt: new Date(now).toISOString() }), now)).toBe("expired");
  expect(getRunStatus(run("c", { dueAt: "2026-12-28T12:00:00+07:00" }), now)).toBe("open");
  expect(getRunStatus(run("d", { dueAt: null }), now)).toBe("open");
  expect(getRunStatus(run("e", { completionRate: 100, dueAt: "2026-12-28T08:59:00+07:00" }), now)).toBe("done");
});

it("keeps ended runs in their own list below, latest deadline first", () => {
  show([run("old", { dueAt: fromNow(-72) }), run("open"), run("done", { completionRate: 100 }), run("recent", { dueAt: fromNow(-1) })]);
  expect(titles("Đang diễn ra")).toEqual(["Bài open"]);
  expect(titles("Đã kết thúc")).toEqual(["Bài done", "Bài recent", "Bài old"]);
});

it("ends an open run after a confirmation that says how many are still working, without opening its progress", async () => {
  show([run("open")]);
  fireEvent.click(screen.getAllByRole("button", { name: "Kết thúc Bài open" })[0]);
  expect(mutate).not.toHaveBeenCalled();
  expect(await screen.findByText("3 em đang làm dở sẽ bị thu bài ngay.")).toBeTruthy();
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Kết thúc" }));
  const [input] = mutate.mock.calls[0];
  expect(input).toMatchObject({ assignmentId: "open", endNow: true });
  expect(Math.abs(Date.parse(input.dueAt) - Date.now())).toBeLessThan(5_000);
  expect(onViewProgress).not.toHaveBeenCalled();
});

it("offers no end button on ended runs or runs that have not opened", () => {
  show([run("expired", { dueAt: fromNow(-1) }), run("later", { startAt: fromNow(2) })]);
  expect(screen.queryByRole("button", { name: /^Kết thúc/ })).toBeNull();
});

it("puts Kiểm tra above Luyện tập and can show one kind only", () => {
  show([run("train", { dueAt: fromNow(2) }), run("test", { kind: "testing", dueAt: fromNow(48) })]);
  expect(titles("Đang diễn ra")).toEqual(["Bài test", "Bài train"]);
  fireEvent.click(screen.getByRole("tab", { name: "Luyện tập · 1" }));
  expect(titles("Đang diễn ra")).toEqual(["Bài train"]);
});
