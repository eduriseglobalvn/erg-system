import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/features/elearning/student-tier/components/tier-fixtures";
import type { ClassLeaderboardEntry } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { ClassFullBoardPage } from "./class-full-board-page";

const api = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock("@/features/elearning/class-leaderboard/api/class-leaderboard-api", async (original) => ({ ...(await original<object>()), loadStudentClassLeaderboard: api.load }));

const e = (rank: number, name: string, xp: number, extra: Partial<ClassLeaderboardEntry> = {}) =>
  ({ rank, studentId: `s${rank}`, studentName: name, xp, streakDays: 3, rankChange: 0, isViewer: false, rankDelta: 0, submittedInPeriod: 2, xpToday: 0, tierKey: null, division: null, frameKey: null, hidden: false, ...extra }) as ClassLeaderboardEntry;

const entries = [
  e(1, "Khánh Thy", 9420, { frameKey: "ct" }),
  e(3, "Cẩm Chi", 2000),
  e(7, "Nguyễn Minh Anh", 1240, { isViewer: true, rankChange: 2 }),
  e(12, "Bạn", 310, { hidden: true }),
];
const board = (over: object = {}) => ({ classId: "c", className: "Lớp 7A", enabled: true, period: "WEEK", scope: "CLASS", periodEndsAt: "2026-11-16T00:00:00Z", viewerHidden: false, me: { rank: 7, size: 32, xp: 1240, gradeRank: 92, gradeSize: 128, xpToNextRank: null, nextRankName: null }, entries, ...over });

beforeEach(() => {
  api.load.mockReset();
  api.load.mockResolvedValue(board());
});

describe("ClassFullBoardPage (H14)", () => {
  it("shows the class by XP for the week, with the viewer bar and the top-3 line", async () => {
    renderWithQuery(<ClassFullBoardPage accountId="d1" classId="c" />);
    expect(await screen.findByText("Bạn hạng 7 / 32 · 1.240 XP")).toBeTruthy();
    expect(screen.getAllByRole("tab", { name: "Tuần này" })[0].getAttribute("aria-selected")).toBe("true");
    expect(screen.queryByRole("tab", { name: /Cả khóa/ })).toBeNull();
    expect(screen.queryByRole("tablist", { name: "Phạm vi" })).toBeNull();
    expect(document.querySelectorAll("[data-design=\"H14.top3Line\"]").length).toBe(1);
    const mine = document.querySelector("[aria-current]") as HTMLElement;
    expect(within(mine).getByText("Bạn")).toBeTruthy();
    expect(within(mine).getByLabelText("Lên 2 hạng")).toBeTruthy();
    expect(api.load).toHaveBeenCalledWith("c", "WEEK", "CLASS", expect.anything());
  });

  it("offers week, month and term", async () => {
    renderWithQuery(<ClassFullBoardPage accountId="d2" classId="c" initialPeriod="TERM" />);
    await screen.findAllByText("Khánh Thy");
    expect(screen.getAllByRole("tab", { name: /^Học kỳ (I|II)$/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("tab", { name: /^Tháng \d+$/ }).length).toBeGreaterThan(0);
    expect(api.load).toHaveBeenCalledWith("c", "TERM", "CLASS", expect.anything());
  });

  it("pins the viewer bar above the dock on phones", async () => {
    renderWithQuery(<ClassFullBoardPage accountId="d4" classId="c" />);
    const bar = await screen.findByText("Hạng 7 · 1.240 XP");
    expect(bar.closest("[data-design='H14m.pinned']")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Tới chỗ tôi" })).toBeTruthy();
  });

  it("hides the name of a student who turned it off, and filters by search", async () => {
    renderWithQuery(<ClassFullBoardPage accountId="d5" classId="c" />);
    expect((await screen.findAllByText("Bạn ẩn tên")).length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText("Tìm bạn"), { target: { value: "thy" } });
    expect(screen.getByText("Khánh Thy")).toBeTruthy();
    expect(screen.queryByText("Nguyễn Minh Anh")).toBeNull();
    expect(screen.getByText("Hiện 1 / 1 bạn")).toBeTruthy();
  });

  it("shows no viewer bar when the board has no 'me'", async () => {
    api.load.mockResolvedValue(board({ me: null }));
    renderWithQuery(<ClassFullBoardPage accountId="d6" classId="c" />);
    await screen.findAllByText("Khánh Thy");
    expect(document.querySelector("[data-design='H14m.pinned']")).toBeNull();
  });

  it("shows an error state", async () => {
    api.load.mockRejectedValue(new Error("boom"));
    renderWithQuery(<ClassFullBoardPage accountId="d3" classId="c" />);
    expect(await screen.findByRole("alert")).toBeTruthy();
  });
});
