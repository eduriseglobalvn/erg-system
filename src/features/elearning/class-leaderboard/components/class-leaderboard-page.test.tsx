import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/test/fixtures/student-tier-fixtures";
import { LmsTeacherShellContext } from "@/features/lms/components/lms-teacher-shell-context";
import type { LmsTeacherShellController } from "@/features/lms/components/use-lms-teacher-shell-controller";
import { ClassLeaderboardPage } from "./class-leaderboard-page";

vi.mock("@tanstack/react-router", () => ({ useLocation: () => ({ pathname: "/admin/leaderboard", searchStr: "" }), useNavigate: () => vi.fn() }));
const api = vi.hoisted(() => ({ classes: vi.fn(), board: vi.fn() }));
vi.mock("@/features/elearning/class-leaderboard/api/class-leaderboard-api", async (original) => ({ ...(await original<object>()), loadLeaderboardClasses: api.classes, loadRankSettings: async () => ({ rankPaused: false, resets: [], events: [] }), loadClassLeaderboard: api.board }));

const all = [{ id: "a1", name: "Lớp 7A", leaderboardEnabled: true }, { id: "b1", name: "Lớp 8B", leaderboardEnabled: true }];
const shell = (selectedSchoolId: string) => ({ selectedSchoolId, classes: [{ id: "a1", schoolId: "s1" }, { id: "b1", schoolId: "s2" }] }) as unknown as LmsTeacherShellController;

beforeEach(() => {
  api.classes.mockResolvedValue(all);
  api.board.mockImplementation(async (_p: string, classId: string) => ({ classId, className: classId, enabled: true, period: "WEEK", scope: "CLASS", periodEndsAt: "", viewerHidden: false, entries: [{ rank: 1, studentId: "s", studentName: "An", xp: 10, streakDays: 0, rankChange: 0, isViewer: false, tierKey: null, division: null, frameKey: null, hidden: false }] }));
});

describe("ClassLeaderboardPage school scope", () => {
  it("offers only classes of the selected school", async () => {
    renderWithQuery(<LmsTeacherShellContext.Provider value={shell("s2")}><ClassLeaderboardPage portal="lms" /></LmsTeacherShellContext.Provider>);
    expect(await screen.findByText("Lớp 8B")).toBeTruthy();
    expect(screen.queryByText("Lớp 7A")).toBeNull();
    expect(api.board).toHaveBeenCalledWith("lms", "b1", "COURSE", expect.anything());
    expect(await screen.findByText("Chưa có học sinh nào được xếp bậc — bậc được cập nhật ngay sau mỗi lần nộp bài.")).toBeTruthy();
  });

  it("opens on the class picked in the top bar (BUG-UI-004)", async () => {
    const value = { selectedSchoolId: "", selectedClass: { id: "b1" }, classes: [] } as unknown as LmsTeacherShellController;
    renderWithQuery(<LmsTeacherShellContext.Provider value={value}><ClassLeaderboardPage portal="lms" /></LmsTeacherShellContext.Provider>);
    expect(await screen.findByRole("heading", { level: 1, name: "Thi đua · Lớp 8B" })).toBeTruthy();
    // the top bar picks the class: no second picker on the page
    expect(screen.queryByRole("combobox", { name: "Lớp" })).toBeNull();
    expect(api.board).toHaveBeenCalledWith("lms", "b1", "COURSE", expect.anything());
    expect(api.board).not.toHaveBeenCalledWith("lms", "a1", "COURSE", expect.anything());
  });

  it("keeps every class without a shell (admin)", async () => {
    renderWithQuery(<ClassLeaderboardPage portal="lcms" />);
    expect(await screen.findByText("Lớp 7A")).toBeTruthy();
    expect(api.board).toHaveBeenCalledWith("lcms", "a1", "COURSE", expect.anything());
  });

  it("filters classes by khối and shows the season tab to admins only (BUG-099/100)", async () => {
    api.classes.mockResolvedValue([{ ...all[0], grade: "7" }, { ...all[1], grade: "8" }]);
    const view = renderWithQuery(<ClassLeaderboardPage portal="lms" />);
    fireEvent.mouseDown(await screen.findByRole("combobox", { name: "Khối" }));
    fireEvent.click(await screen.findByRole("option", { name: "Khối 8" }));
    expect(await screen.findByText("Lớp 8B")).toBeTruthy();
    expect(api.board).toHaveBeenCalledWith("lms", "b1", "COURSE", expect.anything());
    expect(screen.queryByRole("tab", { name: "Mùa & sự kiện" })).toBeNull();
    view.unmount();
    renderWithQuery(<ClassLeaderboardPage portal="lcms" />);
    expect(await screen.findByRole("tab", { name: "Mùa & sự kiện" })).toBeTruthy();
  });

  it("explains the switch scope from a button that does not flip the switch", async () => {
    renderWithQuery(<ClassLeaderboardPage portal="lcms" />);
    const toggle = await screen.findByRole<HTMLInputElement>("switch", { name: "Hiện xếp hạng cho học sinh" });
    const info = screen.getByRole("button", { name: "Phạm vi của công tắc xếp hạng" });
    fireEvent.mouseOver(info);
    expect((await screen.findByRole("tooltip")).textContent).toBe("Chỉ áp dụng cho lớp đang chọn");
    fireEvent.click(info);
    expect(toggle.checked).toBe(true);
  });
});
