import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { expect, it, vi } from "vitest";

import { todayInput } from "@/domain/formatters/format-date";
import { streakNudge, useStudentSidebarData } from "@/features/elearning/student-dashboard/hooks/use-student-sidebar-data";

const api = vi.hoisted(() => ({ board: vi.fn(), pet: vi.fn(), rank: vi.fn() }));
vi.mock("@/features/elearning/student-pet/api/student-pet-api", async (original) => ({ ...(await original<object>()), loadMyPet: api.pet }));
vi.mock("@/features/elearning/class-leaderboard/api/class-leaderboard-api", async (original) => ({ ...(await original<object>()), loadStudentClassLeaderboard: api.board }));
vi.mock("@/features/elearning/student-tier/api/student-tier-api", async (original) => ({ ...(await original<object>()), loadMyRank: api.rank }));

it("nudges only a live streak with nothing handed in yet today", () => {
  expect(streakNudge(12, false)).toBe(13);
  expect(streakNudge(12, true)).toBeNull();
  expect(streakNudge(0, false)).toBeNull();
  expect(streakNudge(null, null)).toBeNull();
});

it("fetches class, streak and rank itself as soon as the profile enables the leaderboard", async () => {
  api.pet.mockRejectedValue(new Error("no pet"));
  api.rank.mockResolvedValue({ tierKey: "dong", division: 2, lp: 47, inSeries: false, seriesWins: 0, seriesLosses: 0, seriesGamesLeft: 0, gradeRank: 9 });
  api.board.mockResolvedValue({ enabled: true, className: "7A", me: { rank: 4 }, entries: [{ isViewer: true, streakDays: 12, xpToday: 0 }] });
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
  const { result } = renderHook(() => useStudentSidebarData({ accountId: "a1", classId: "class-7a", leaderboardEnabled: true }), { wrapper });
  await waitFor(() => expect(result.current.className).toBe("7A"));
  await waitFor(() => expect(result.current.tier).toBe("dong"));
  expect(result.current).toMatchObject({ division: 2, rankLabel: "Đồng 2 · 47 XP", rank: 9, streakDays: 12, streakNudge: 13 });
  expect(api.board).toHaveBeenCalledWith("class-7a", "COURSE", "CLASS", expect.anything());
});

it("prefers the PET streak (open days, pause-safe) over the calendar streak of the board", async () => {
  api.rank.mockResolvedValue({ tierKey: "go", division: 4, lp: 0, inSeries: false, seriesWins: 0, seriesLosses: 0, seriesGamesLeft: 0, gradeRank: null });
  api.board.mockResolvedValue({ enabled: true, className: "7A", entries: [{ isViewer: true, streakDays: 0, xpToday: 0 }] });
  api.pet.mockResolvedValue({ streak: 3 });
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
  const { result } = renderHook(() => useStudentSidebarData({ accountId: "a4", classId: "c", leaderboardEnabled: true }), { wrapper });
  await waitFor(() => expect(result.current.streakDays).toBe(3));
  await waitFor(() => expect(result.current.streakNudge).toBe(4));
});

it("shows a new student as Gỗ 4 · 0 XP, and the series while one runs", async () => {
  api.rank.mockResolvedValue({ tierKey: "go", division: 4, lp: 0, inSeries: false, seriesWins: 0, seriesLosses: 0, seriesGamesLeft: 0, gradeRank: null });
  api.board.mockResolvedValue({ enabled: false, entries: [] });
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
  const { result } = renderHook(() => useStudentSidebarData({ accountId: "a2", classId: "c", leaderboardEnabled: false }), { wrapper });
  await waitFor(() => expect(result.current.rankLabel).toBe("Gỗ 4 · 0 XP"));
  expect(result.current).toMatchObject({ division: 4, rank: null, tier: "go" });

  api.rank.mockResolvedValue({ tierKey: "dong", division: 1, lp: 100, inSeries: true, seriesWins: 1, seriesLosses: 0, seriesGamesLeft: 2, gradeRank: null });
  const series = renderHook(() => useStudentSidebarData({ accountId: "a3", classId: "c", leaderboardEnabled: false }), { wrapper });
  await waitFor(() => expect(series.result.current.rankLabel).toBe("Chuỗi thăng hạng 1–0, còn 2 bài"));
});

it("drops the reminder once a hand-in is on today's PET list, even when it earned no XP", async () => {
  api.rank.mockResolvedValue(null);
  api.board.mockResolvedValue({ enabled: true, className: "7A", entries: [{ isViewer: true, streakDays: 3, xpToday: 0 }] });
  api.pet.mockResolvedValue({ streak: 3, streakDays: [todayInput()] });
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
  const { result } = renderHook(() => useStudentSidebarData({ accountId: "a5", classId: "c", leaderboardEnabled: true }), { wrapper });
  await waitFor(() => expect(result.current.streakDays).toBe(3));
  expect(result.current.streakNudge).toBeNull();
});
