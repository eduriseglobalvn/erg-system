import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { expect, it, vi } from "vitest";

import { todayInput } from "@/domain/formatters/format-date";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { streakNudge, useStudentSidebarData } from "@/features/elearning/student-dashboard/hooks/use-student-sidebar-data";

const api = vi.hoisted(() => ({ board: vi.fn(), pet: vi.fn(), rank: vi.fn() }));
vi.mock("@/features/elearning/student-pet/api/student-pet-api", async (original) => ({ ...(await original<object>()), loadMyPet: api.pet }));
vi.mock("@/features/elearning/class-leaderboard/api/class-leaderboard-api", async (original) => ({ ...(await original<object>()), loadStudentClassLeaderboard: api.board }));
vi.mock("@/features/elearning/student-tier/api/student-tier-api", async (original) => ({ ...(await original<object>()), loadMyRank: api.rank }));

const KEEP_13 = "Làm 1 bài hôm nay để giữ chuỗi 13 ngày";
const GROW = "Làm thêm 1 bài để tăng chuỗi";
// 10:00 on 22/12/2026 in Vietnam; the streak follows Vietnam days.
const NOW = Date.parse("2026-12-22T03:00:00Z");
const work = (extra: Partial<StudentDashboardAssignment> = {}) => ({ id: "a", quizId: "q", status: "not_started", ...extra }) as StudentDashboardAssignment;
const dueToday = work({ dueAt: "2026-12-22T14:00:00Z" });
const dueLater = work({ dueAt: "2026-12-22T17:00:00Z" }); // 00:00 on 23/12 in Vietnam
const missedToday = work({ closed: true, dueAt: "2026-12-22T01:00:00Z", status: "overdue" });

it("nudges only a live streak with nothing handed in yet today", () => {
  expect(streakNudge(12, false, [dueToday], NOW)).toBe(KEEP_13);
  expect(streakNudge(12, true, [dueToday], NOW)).toBeNull();
  expect(streakNudge(0, false, [dueToday], NOW)).toBeNull();
  expect(streakNudge(null, null, [dueToday], NOW)).toBeNull();
});

it("says the streak is at risk only when work falls due today (#342)", () => {
  expect(streakNudge(12, false, [dueLater], NOW)).toBe(GROW);
  expect(streakNudge(12, false, [work()], NOW)).toBe(GROW);
  // Missed this morning: any other hand-in today still saves the streak.
  expect(streakNudge(12, false, [missedToday, dueLater], NOW)).toBe(KEEP_13);
});

it("stays silent when no hand-in could count: all done, closed, not open yet, or still loading (#342)", () => {
  expect(streakNudge(12, false, [], NOW)).toBeNull();
  expect(streakNudge(12, false, undefined, NOW)).toBeNull();
  // Only the first hand-in of an assignment counts, so a redo or a granted retake does not help.
  expect(streakNudge(12, false, [work({ status: "submitted" }), work({ submittedAt: "2026-12-20T03:00:00Z" })], NOW)).toBeNull();
  expect(streakNudge(12, false, [missedToday], NOW)).toBeNull();
  expect(streakNudge(12, false, [work({ dueAt: "2026-12-22T02:59:00Z" })], NOW)).toBeNull();
  expect(streakNudge(12, false, [work({ startAt: "2026-12-23T03:00:00Z" })], NOW)).toBeNull();
});

it("fetches class, streak and rank itself as soon as the profile enables the leaderboard", async () => {
  api.pet.mockRejectedValue(new Error("no pet"));
  api.rank.mockResolvedValue({ tierKey: "dong", division: 2, lp: 47, inSeries: false, seriesWins: 0, seriesLosses: 0, seriesGamesLeft: 0, gradeRank: 9 });
  api.board.mockResolvedValue({ enabled: true, className: "7A", me: { rank: 4 }, entries: [{ isViewer: true, streakDays: 12, xpToday: 0 }] });
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
  const { result } = renderHook(() => useStudentSidebarData({ accountId: "a1", assignments: [work()], classId: "class-7a", leaderboardEnabled: true }), { wrapper });
  await waitFor(() => expect(result.current.className).toBe("7A"));
  await waitFor(() => expect(result.current.tier).toBe("dong"));
  expect(result.current).toMatchObject({ division: 2, rankLabel: "Đồng 2 · 47 XP", rank: 9, streakDays: 12, streakNudge: GROW });
  expect(api.board).toHaveBeenCalledWith("class-7a", "COURSE", "CLASS", expect.anything());
});

it("prefers the PET streak (open days, pause-safe) over the calendar streak of the board", async () => {
  api.rank.mockResolvedValue({ tierKey: "go", division: 4, lp: 0, inSeries: false, seriesWins: 0, seriesLosses: 0, seriesGamesLeft: 0, gradeRank: null });
  api.board.mockResolvedValue({ enabled: true, className: "7A", entries: [{ isViewer: true, streakDays: 0, xpToday: 0 }] });
  api.pet.mockResolvedValue({ streak: 3 });
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
  const { result } = renderHook(() => useStudentSidebarData({ accountId: "a4", assignments: [work()], classId: "c", leaderboardEnabled: true }), { wrapper });
  await waitFor(() => expect(result.current.streakDays).toBe(3));
  await waitFor(() => expect(result.current.streakNudge).toBe(GROW));
});

it("drops the reminder while the admin pauses the PET: a hand-in then neither keeps nor grows the streak", async () => {
  api.rank.mockResolvedValue(null);
  api.board.mockResolvedValue({ enabled: false, entries: [] });
  api.pet.mockResolvedValue({ paused: true, streak: 3, streakDays: [] });
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
  const { result } = renderHook(() => useStudentSidebarData({ accountId: "a6", assignments: [work()], classId: "c", leaderboardEnabled: false }), { wrapper });
  await waitFor(() => expect(result.current.streakDays).toBe(3));
  expect(result.current.streakNudge).toBeNull();
});

it("shows a new student as Gỗ 4 · 0 XP, and the series while one runs", async () => {
  api.rank.mockResolvedValue({ tierKey: "go", division: 4, lp: 0, inSeries: false, seriesWins: 0, seriesLosses: 0, seriesGamesLeft: 0, gradeRank: null });
  api.board.mockResolvedValue({ enabled: false, entries: [] });
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
  const { result } = renderHook(() => useStudentSidebarData({ accountId: "a2", assignments: [], classId: "c", leaderboardEnabled: false }), { wrapper });
  await waitFor(() => expect(result.current.rankLabel).toBe("Gỗ 4 · 0 XP"));
  expect(result.current).toMatchObject({ division: 4, rank: null, tier: "go" });

  api.rank.mockResolvedValue({ tierKey: "dong", division: 1, lp: 100, inSeries: true, seriesWins: 1, seriesLosses: 0, seriesGamesLeft: 2, gradeRank: null });
  const series = renderHook(() => useStudentSidebarData({ accountId: "a3", assignments: [], classId: "c", leaderboardEnabled: false }), { wrapper });
  await waitFor(() => expect(series.result.current.rankLabel).toBe("Chuỗi thăng hạng 1–0, còn 2 trận"));
});

it("drops the reminder once a hand-in is on today's PET list, even when it earned no XP", async () => {
  api.rank.mockResolvedValue(null);
  api.board.mockResolvedValue({ enabled: true, className: "7A", entries: [{ isViewer: true, streakDays: 3, xpToday: 0 }] });
  api.pet.mockResolvedValue({ streak: 3, streakDays: [todayInput()] });
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
  const { result } = renderHook(() => useStudentSidebarData({ accountId: "a5", assignments: [work()], classId: "c", leaderboardEnabled: true }), { wrapper });
  await waitFor(() => expect(result.current.streakDays).toBe(3));
  expect(result.current.streakNudge).toBeNull();
});
