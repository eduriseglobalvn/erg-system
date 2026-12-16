import { fireEvent, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { canNavigateToLmsPath } from "@/features/lms/navigation/lms-navigation";
import { RANKED, renderWithQuery } from "@/test/fixtures/student-tier-fixtures";
import { TeacherXpDetailRoute } from "./xp-detail-page";

const api = vi.hoisted(() => ({ loadLeaderboardClasses: vi.fn(), loadClassRanks: vi.fn(), loadStudentRankHistory: vi.fn() }));
vi.mock("@/features/elearning/class-leaderboard/api/class-leaderboard-api", async (original) => ({ ...(await original<object>()), ...api }));

it("opens one student's XP changes with their calculation", async () => {
  api.loadLeaderboardClasses.mockResolvedValue([{ id: "a1", name: "Lớp 7A", leaderboardEnabled: true, grade: "7" }]);
  api.loadClassRanks.mockResolvedValue([{ studentId: "s1", name: "Minh Anh" }]);
  api.loadStudentRankHistory.mockResolvedValue({ tierKey: "bac", division: 3, lp: 47, placementRemaining: 0, placementWins: 0, season: RANKED.season, moves: [], changes: RANKED.recentChanges });
  renderWithQuery(<TeacherXpDetailRoute />);
  expect(await screen.findByText("Chọn một học sinh")).toBeTruthy();
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Học sinh" }));
  fireEvent.click(await screen.findByRole("option", { name: "Minh Anh" }));
  expect(await screen.findByText("Làm đúng: 17 XP")).toBeTruthy();
  expect(api.loadStudentRankHistory).toHaveBeenCalledWith("lms", "a1", "s1", expect.anything());
});

it("shows the menu entry to teachers who may read the rank history", () => {
  expect(canNavigateToLmsPath("/teacher/xp-detail", ["elearning.leaderboard.manage"], [])).toBe(true);
  expect(canNavigateToLmsPath("/teacher/xp-detail", ["lms.grade.read"], [])).toBe(false);
});
