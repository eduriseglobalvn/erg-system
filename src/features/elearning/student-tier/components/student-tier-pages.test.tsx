import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FramePickerPage } from "@/features/elearning/student-tier/components/frame-picker-page";
import { GradeRankBoardPage } from "@/features/elearning/student-tier/components/grade-rank-board-page";
import { RankMoveDialog, RankMoveGate } from "@/features/elearning/student-tier/components/rank-move-dialog";
import { RankPage } from "@/features/elearning/student-tier/components/rank-page";
import { CHALLENGER, MY_FRAMES, PLACING, PROMOTED, RANKED, RANK_BOARD, renderWithQuery } from "@/test/fixtures/student-tier-fixtures";
import { setPersistedJsonValue } from "@/stores/persisted-store";

const api = vi.hoisted(() => ({ loadMyRank: vi.fn(), loadGradeRankBoard: vi.fn(), loadMyFrames: vi.fn(), selectFrame: vi.fn(), acknowledgeRankMove: vi.fn() }));
vi.mock("@/features/elearning/student-tier/api/student-tier-api", async (original) => ({ ...(await original<object>()), ...api }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), warning: vi.fn() } }));

const contained = () => document.body.querySelectorAll(".MuiButton-contained").length;

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  api.loadMyRank.mockResolvedValue(RANKED);
  api.loadGradeRankBoard.mockResolvedValue(RANK_BOARD);
  api.loadMyFrames.mockResolvedValue(MY_FRAMES);
  api.selectFrame.mockResolvedValue({});
  api.acknowledgeRankMove.mockResolvedValue(true);
});

describe("RankPage (H15)", () => {
  it("shows tier, division and LP with the bar to the next division", async () => {
    renderWithQuery(<RankPage accountId="r1" studentName="Nguyễn Minh Anh" gradeLabel="khối 7" />);
    expect(await screen.findByText("Bạc 3 · 47 LP")).toBeTruthy();
    expect(screen.getByText("Mùa học kỳ I · kết thúc 15/01/2027")).toBeTruthy();
    expect(screen.getByText("#12 / 128 khối 7")).toBeTruthy();
    expect(screen.getByText("Khiên: còn 2 bài không rớt bậc")).toBeTruthy();
    expect(screen.getByText("Lên Bạc 2")).toBeTruthy();
    expect(screen.getByText("Còn 53 LP · dưới 0 LP thì xuống cấp")).toBeTruthy();
    expect(screen.queryByText(/Thách đấu/)).toBeNull();
    expect(screen.getByRole("button", { name: "Làm bài lấy LP" })).toBeTruthy();
    expect(contained()).toBe(1);
  });

  it("lists LP history with reasons, newest first", async () => {
    renderWithQuery(<RankPage accountId="r2" studentName="Nguyễn Minh Anh" />);
    const history = await screen.findByRole("region", { name: "Lịch sử LP" });
    const items = within(history).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(within(items[0]).getByText("Phân số và số thập phân")).toBeTruthy();
    expect(within(items[0]).getByText("Điểm bài +17")).toBeTruthy();
    expect(within(items[0]).getByText("+17 LP")).toBeTruthy();
    expect(within(items[1]).getByText("Nộp trễ −20")).toBeTruthy();
    expect(within(items[1]).getByText("−30 LP")).toBeTruthy();
    expect(within(items[2]).getByText("Bỏ bài −50")).toBeTruthy();
  });

  it("shows placement progress and no tier while placing", async () => {
    api.loadMyRank.mockResolvedValue(PLACING);
    renderWithQuery(<RankPage accountId="r3" studentName="Nguyễn Minh Anh" />);
    expect(await screen.findByText("Đang định vị")).toBeTruthy();
    expect(screen.getByRole("img", { name: "Đã làm 1 trên 3 bài định vị" })).toBeTruthy();
    expect(screen.getByText("Còn 2 bài định vị")).toBeTruthy();
    expect(screen.queryByText(/· \d+ LP$/)).toBeNull();
    expect(screen.queryByText("Bạn ở đây")).toBeNull();
    expect(screen.getByText("Chưa có bài nào được tính LP trong mùa này.")).toBeTruthy();
    expect(contained()).toBe(1);
  });

  it("shows Cao thủ with uncapped LP and the Thách đấu badge", async () => {
    api.loadMyRank.mockResolvedValue(CHALLENGER);
    renderWithQuery(<RankPage accountId="r4" studentName="Nguyễn Minh Anh" />);
    expect(await screen.findByText("Cao thủ · 312 LP")).toBeTruthy();
    expect(screen.getByText("Thách đấu #3")).toBeTruthy();
    expect(screen.queryByText(/^Lên /)).toBeNull();
    expect(screen.getByText(/Cao thủ không còn cấp/)).toBeTruthy();
  });

  it("drops the down-a-division hint at the floor and names the shield at division 4", async () => {
    api.loadMyRank.mockResolvedValue({ ...RANKED, tierKey: "go", division: 4, lp: 10, shieldRemaining: 0 });
    const { unmount } = renderWithQuery(<RankPage accountId="r6" studentName="Nguyễn Minh Anh" />);
    expect(await screen.findByText("Còn 90 LP")).toBeTruthy();
    unmount();
    api.loadMyRank.mockResolvedValue({ ...RANKED, division: 4 });
    renderWithQuery(<RankPage accountId="r7" studentName="Nguyễn Minh Anh" />);
    expect(await screen.findByText("Còn 53 LP · có khiên nên không rớt bậc")).toBeTruthy();
  });

  it("shows the error state for a placed rank with an unknown tier", async () => {
    api.loadMyRank.mockResolvedValue({ ...RANKED, tierKey: "zz" });
    renderWithQuery(<RankPage accountId="r8" studentName="Nguyễn Minh Anh" />);
    expect(await screen.findByRole("button", { name: "Thử lại" })).toBeTruthy();
    expect(screen.queryByText(/định vị/)).toBeNull();
  });

  it("shows an error state with retry", async () => {
    api.loadMyRank.mockRejectedValue(new Error("boom"));
    renderWithQuery(<RankPage accountId="r5" studentName="Nguyễn Minh Anh" />);
    expect(await screen.findByRole("button", { name: "Thử lại" })).toBeTruthy();
  });
});

describe("GradeRankBoardPage", () => {
  it("lists the grade by rank with the viewer highlighted", async () => {
    renderWithQuery(<GradeRankBoardPage accountId="g1" gradeLabel="khối 7" />);
    const list = await screen.findByRole("list", { name: "Bảng rank khối" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(3);
    expect(within(rows[0]).getByText("Khánh Thy")).toBeTruthy();
    expect(within(rows[0]).getByText("Thách đấu")).toBeTruthy();
    expect(within(rows[0]).getByText("412 LP")).toBeTruthy();
    expect(rows[2].getAttribute("aria-current")).toBe("true");
    expect(within(rows[2]).getByText("Nguyễn Minh Anh (bạn)")).toBeTruthy();
    expect(within(rows[2]).getByText("Bạc 3")).toBeTruthy();
  });

  it("shows an empty state before anyone is placed", async () => {
    api.loadGradeRankBoard.mockResolvedValue([]);
    renderWithQuery(<GradeRankBoardPage accountId="g2" />);
    expect(await screen.findByText("Chưa có ai được xếp hạng")).toBeTruthy();
  });
});

describe("RankMoveDialog (H16)", () => {
  const base = { studentName: "Nguyễn Minh Anh", open: true, onClose: vi.fn(), onUseFrame: vi.fn(), onViewRank: vi.fn() };

  it("celebrates a promotion into a new tier and offers its frame", () => {
    renderWithQuery(<RankMoveDialog {...base} move={PROMOTED} />);
    expect(screen.getByText("Lên bậc Bạc!")).toBeTruthy();
    expect(screen.getByText("Đồng 1")).toBeTruthy();
    expect(screen.getAllByText("Bạc 4").length).toBeGreaterThan(0);
    expect(screen.getByText("Khung viền Bạc đã mở")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Dùng khung Bạc" })).toBeTruthy();
    expect(contained()).toBe(1);
  });

  it("names a promotion within the tier and a demotion calmly", () => {
    const { unmount } = renderWithQuery(<RankMoveDialog {...base} move={{ ...PROMOTED, fromKey: "bac", fromDivision: 3, toDivision: 2 }} />);
    expect(screen.getByText("Lên Bạc 2!")).toBeTruthy();
    expect(screen.queryByText(/Khung viền/)).toBeNull();
    unmount();
    renderWithQuery(<RankMoveDialog {...base} move={{ ...PROMOTED, kind: "DEMOTED", fromKey: "bac", fromDivision: 3, toDivision: 4 }} />);
    expect(screen.getByText("Bạn xuống Bạc 4")).toBeTruthy();
    expect(document.querySelector("[data-design='H16.rays']")).toBeNull();
  });

  it("announces the placement result", () => {
    renderWithQuery(<RankMoveDialog {...base} move={{ ...PROMOTED, kind: "PLACED", fromKey: null, fromDivision: null, toKey: "dong", toDivision: 4 }} />);
    expect(screen.getByText("Bạn được xếp Đồng 4")).toBeTruthy();
    expect(screen.getByText("Khung viền Đồng đã mở")).toBeTruthy();
  });
});

describe("RankMoveGate", () => {
  it("records history on the first visit without toasting, then toasts only new changes", async () => {
    const { unmount } = renderWithQuery(<RankMoveGate accountId="t1" studentName="Minh Anh" onViewRank={vi.fn()} />);
    await waitFor(() => expect(api.loadMyRank).toHaveBeenCalled());
    await waitFor(() => expect(localStorage.getItem("erg-learning.rank-last-change.t1")).toContain("c3"));
    expect(toast.success).not.toHaveBeenCalled();
    unmount();
    setPersistedJsonValue("erg-learning.rank-last-change.t2", "c1");
    renderWithQuery(<RankMoveGate accountId="t2" studentName="Minh Anh" onViewRank={vi.fn()} />);
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("+17 LP · Bạc 3", { description: "Phân số và số thập phân" }));
    expect(toast.warning).toHaveBeenCalledWith("−30 LP · Bạc 3", { description: "Hình học không gian" });
  });

  it("shows the pending move once and acknowledges it", async () => {
    api.loadMyRank.mockResolvedValue({ ...RANKED, pendingMove: PROMOTED });
    renderWithQuery(<RankMoveGate accountId="t3" studentName="Minh Anh" onViewRank={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Để sau" }));
    await waitFor(() => expect(api.acknowledgeRankMove).toHaveBeenCalledWith("m1"));
  });
});

describe("FramePickerPage (H17)", () => {
  it("saves only after a change and keeps locked frames disabled", async () => {
    renderWithQuery(<FramePickerPage accountId="c1" studentName="Nguyễn Minh Anh" className="Lớp 7A" />);
    expect(await screen.findByText("4 / 8 đã mở · khung đã mở giữ mãi, kể cả khi tụt bậc hay sang khóa mới")).toBeTruthy();
    const save = screen.getByRole("button", { name: "Lưu khung Đồng" }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    expect(screen.getByText("Lên Bạc để mở")).toBeTruthy();
    expect(screen.getByText("Lớp 7A")).toBeTruthy();
    expect(screen.getByText("Đã đạt ở khóa hè 2026")).toBeTruthy();
    expect(screen.getByRole("radio", { name: /Bạc Lên Bạc để mở/ }).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(screen.getByRole("radio", { name: /Sắt/ }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu khung Sắt" }));
    await waitFor(() => expect(api.selectFrame).toHaveBeenCalledWith("sat"));
    expect(contained()).toBe(1);
  });
});
