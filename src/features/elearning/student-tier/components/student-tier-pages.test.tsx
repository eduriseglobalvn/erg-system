import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FramePickerPage } from "@/features/elearning/student-tier/components/frame-picker-page";
import { GradeRankBoardPage } from "@/features/elearning/student-tier/components/grade-rank-board-page";
import { RankMoveDialog, RankMoveGate } from "@/features/elearning/student-tier/components/rank-move-dialog";
import { RankPage } from "@/features/elearning/student-tier/components/rank-page";
import { CHALLENGER, IN_SERIES, MY_FRAMES, NEW_STUDENT, PROMOTED, RANKED, RANK_BOARD, renderWithQuery } from "@/test/fixtures/student-tier-fixtures";
import { setPersistedJsonValue } from "@/stores/persisted-store";

const api = vi.hoisted(() => ({ loadMyRank: vi.fn(), loadMyRankHistory: vi.fn(), loadGradeRankBoard: vi.fn(), loadMasterRankBoard: vi.fn(), loadMyFrames: vi.fn(), selectFrame: vi.fn(), acknowledgeRankMove: vi.fn() }));
vi.mock("@/features/elearning/student-tier/api/student-tier-api", async (original) => ({ ...(await original<object>()), ...api }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), warning: vi.fn() } }));

const contained = () => document.body.querySelectorAll(".MuiButton-contained").length;

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  api.loadMyRank.mockResolvedValue(RANKED);
  api.loadMyRankHistory.mockRejectedValue(new Error("offline")); // the latest changes of the rank stand in
  api.loadGradeRankBoard.mockResolvedValue(RANK_BOARD);
  api.loadMasterRankBoard.mockResolvedValue([]);
  api.loadMyFrames.mockResolvedValue(MY_FRAMES);
  api.selectFrame.mockResolvedValue({});
  api.acknowledgeRankMove.mockResolvedValue(true);
});

describe("RankPage (H15)", () => {
  it("shows tier, division and XP with the bar to the next division", async () => {
    renderWithQuery(<RankPage accountId="r1" studentName="Nguyễn Minh Anh" gradeLabel="khối 7" />);
    expect(await screen.findByText("Bạc 3 · 47 XP")).toBeTruthy();
    expect(screen.getByText("Mùa 2026–2027 · kết thúc 31/08/2027")).toBeTruthy();
    expect(screen.getByText("#12 / 128 khối 7")).toBeTruthy();
    expect(screen.getByText("Khiên: còn 2 bài không rớt bậc")).toBeTruthy();
    expect(screen.getByText("Lên Bạc 2")).toBeTruthy();
    expect(screen.getByText("Còn 653 XP · dưới 0 XP thì xuống cấp")).toBeTruthy();
    expect(screen.getByText("47 / 700 XP")).toBeTruthy();
    expect(screen.queryByText(/^Thách đấu #/)).toBeNull();
    expect(screen.getByText("#12 / 128 bạn")).toBeTruthy();
    expect(screen.getByText("Bạn còn 5 bậc nữa tới Cao thủ · đang có 0 bạn khối 7")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Làm bài lấy XP" })).toBeTruthy();
    expect(contained()).toBe(1);
  });

  it("shows real frames on the 9-step ladder (no Lục bảo / Đại cao thủ) and the new XP rules in a tab", async () => {
    renderWithQuery(<RankPage accountId="r1b" studentName="Nguyễn Minh Anh" />);
    await screen.findByText("Bạc 3 · 47 XP");
    const steps = [...within(screen.getByRole("region", { name: "11 bậc trong mùa" })).getAllByRole("listitem")].map((li) => li.querySelector("img")?.getAttribute("src"));
    expect(steps).toEqual(["go", "sat", "dong", "bac", "vang", "bk", "lb", "kc", "ct", "dct", "td"].map((k) => `/rank-frames/crest-${k}.webp`));
    fireEvent.click(screen.getByRole("tab", { name: "Cách tính XP" }));
    expect(screen.getByText("Mỗi Module có 1.500 XP, chia cho các chủ đề. Chủ đề nhiều câu thì có nhiều XP hơn.")).toBeTruthy();
    expect(screen.getByText(/bạn làm đúng 8 trên 10 câu \(80%\) thì nhận 160 XP/)).toBeTruthy();
    expect(screen.queryByText("Nhân theo bậc")).toBeNull();
  });

  it("lists XP history with reasons, newest first", async () => {
    renderWithQuery(<RankPage accountId="r2" studentName="Nguyễn Minh Anh" />);
    const history = await screen.findByRole("region", { name: "Lịch sử XP" });
    const items = within(history).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(within(items[0]).getByText("Phân số và số thập phân")).toBeTruthy();
    expect(within(items[0]).getByText("Làm đúng: 17 XP")).toBeTruthy();
    expect(within(items[0]).getByText("+17 XP")).toBeTruthy();
    expect(within(items[1]).getByText("Nộp trễ −20")).toBeTruthy();
    expect(within(items[1]).getByText("−30 XP")).toBeTruthy();
    expect(within(items[2]).getByText("Bỏ bài −50")).toBeTruthy();
  });

  it("shows the whole history, filtered and summed", async () => {
    const row = RANKED.recentChanges[0];
    api.loadMyRankHistory.mockResolvedValue([...RANKED.recentChanges, ...Array.from({ length: 20 }, (_, i) => ({ ...row, id: `old-${i}`, at: "2026-10-02T08:00:00Z" }))]);
    renderWithQuery(<RankPage accountId="r2b" studentName="Nguyễn Minh Anh" />);
    expect(await screen.findByText("23 dòng · được cộng +357 XP · bị trừ −80 XP")).toBeTruthy();
    const history = screen.getByRole("region", { name: "Lịch sử XP" });
    expect(within(history).getAllByRole("listitem")).toHaveLength(20);
    fireEvent.click(screen.getByRole("button", { name: "Xem thêm (còn 3)" }));
    expect(within(history).getAllByRole("listitem")).toHaveLength(23);
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Kết quả" }));
    fireEvent.click(await screen.findByRole("option", { name: "Bị trừ" }));
    expect(within(history).getAllByRole("listitem")).toHaveLength(2);
  });

  it("starts a new student at Gỗ 4 with no placement step", async () => {
    api.loadMyRank.mockResolvedValue(NEW_STUDENT);
    renderWithQuery(<RankPage accountId="r3" studentName="Nguyễn Minh Anh" />);
    expect(await screen.findByText("Gỗ 4 · 0 XP")).toBeTruthy();
    expect(screen.getByText("Còn 200 XP")).toBeTruthy();
    expect(screen.queryByText(/định vị/i)).toBeNull();
    expect(screen.getByText("Chưa có bài nào được tính XP trong mùa này.")).toBeTruthy();
    expect(contained()).toBe(1);
  });

  it("shows the promotion series under the bar while it runs", async () => {
    api.loadMyRank.mockResolvedValue(IN_SERIES);
    renderWithQuery(<RankPage accountId="r9" studentName="Nguyễn Minh Anh" />);
    expect(await screen.findByText("Chuỗi thăng hạng 3 trận, từ 8 điểm là thắng. Đã thắng 1, thua 0. Thắng thêm 1 trận là lên Bạc 4. Thua thêm 2 trận là rớt chuỗi, XP về nửa thanh.")).toBeTruthy();
  });

  it("shows a top-10 Cao thủ as Thách đấu with uncapped XP", async () => {
    api.loadMyRank.mockResolvedValue(CHALLENGER);
    renderWithQuery(<RankPage accountId="r4" studentName="Nguyễn Minh Anh" />);
    expect(await screen.findByText("Thách đấu · 312 XP")).toBeTruthy();
    expect(screen.getByText("Thách đấu #3")).toBeTruthy();
    expect(screen.queryByText(/^Lên /)).toBeNull();
    expect(screen.getByText(/Cao thủ không còn cấp/)).toBeTruthy();
  });

  it("drops the down-a-division hint at the floor and names the shield at division 4", async () => {
    api.loadMyRank.mockResolvedValue({ ...RANKED, tierKey: "go", division: 4, lp: 10, shieldRemaining: 0 });
    const { unmount } = renderWithQuery(<RankPage accountId="r6" studentName="Nguyễn Minh Anh" />);
    expect(await screen.findByText("Còn 190 XP")).toBeTruthy();
    unmount();
    api.loadMyRank.mockResolvedValue({ ...RANKED, division: 4 });
    renderWithQuery(<RankPage accountId="r7" studentName="Nguyễn Minh Anh" />);
    expect(await screen.findByText("Còn 653 XP · có khiên nên không rớt bậc")).toBeTruthy();
  });

  it("shows the error state for a rank with an unknown tier", async () => {
    api.loadMyRank.mockResolvedValue({ ...RANKED, tierKey: "zz" });
    renderWithQuery(<RankPage accountId="r8" studentName="Nguyễn Minh Anh" />);
    expect(await screen.findByRole("button", { name: "Thử lại" })).toBeTruthy();
  });

  it("shows an error state with retry", async () => {
    api.loadMyRank.mockRejectedValue(new Error("boom"));
    renderWithQuery(<RankPage accountId="r5" studentName="Nguyễn Minh Anh" />);
    expect(await screen.findByRole("button", { name: "Thử lại" })).toBeTruthy();
  });
});

describe("GradeRankBoardPage", () => {
  it("puts the top 3 on the podium and lists the rest with the viewer highlighted", async () => {
    renderWithQuery(<GradeRankBoardPage accountId="g1" gradeLabel="khối 7" />);
    const list = await screen.findByRole("list", { name: "Rank khối 7" });
    const podium = document.querySelector("[data-design='RankV2.podium']") as HTMLElement;
    expect(within(podium).getByText("Khánh Thy")).toBeTruthy();
    expect(within(podium).getByText("412 XP")).toBeTruthy();
    expect(within(podium).getByRole("img", { name: "Thách đấu" })).toBeTruthy();
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(1);
    expect(rows[0].getAttribute("aria-current")).toBe("true");
    expect(within(rows[0]).getByText("Nguyễn Minh Anh (bạn)")).toBeTruthy();
    expect(within(rows[0]).getByText("Bạc 3 · 7A1")).toBeTruthy();
  });

  it("asks the server for the class or system board and names it", async () => {
    renderWithQuery(<GradeRankBoardPage accountId="g3" gradeLabel="khối 7" scope="SYSTEM" />);
    expect(await screen.findByRole("list", { name: "Toàn hệ thống khối 7" })).toBeTruthy();
    expect(api.loadGradeRankBoard).toHaveBeenLastCalledWith(50, "SYSTEM", expect.anything());
    renderWithQuery(<GradeRankBoardPage accountId="g4" scope="CLASS" />);
    expect(await screen.findByRole("list", { name: "Rank lớp" })).toBeTruthy();
    expect(api.loadGradeRankBoard).toHaveBeenLastCalledWith(50, "CLASS", expect.anything());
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
    expect(screen.getByText("Chúc mừng! Bạn đã lên Bạc 4")).toBeTruthy();
    expect(screen.getByText("Đồng 1")).toBeTruthy();
    expect(screen.getAllByText("Bạc 4").length).toBeGreaterThan(0);
    expect(screen.getByText("Khung viền Bạc đã mở")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Dùng khung Bạc" })).toBeTruthy();
    expect(contained()).toBe(1);
  });

  it("names a promotion within the tier and a demotion calmly", () => {
    const { unmount } = renderWithQuery(<RankMoveDialog {...base} move={{ ...PROMOTED, fromKey: "bac", fromDivision: 3, toDivision: 2 }} />);
    expect(screen.getByText("Chúc mừng! Bạn đã lên Bạc 2")).toBeTruthy();
    expect(screen.queryByText(/Khung viền/)).toBeNull();
    unmount();
    renderWithQuery(<RankMoveDialog {...base} move={{ ...PROMOTED, kind: "DEMOTED", fromKey: "bac", fromDivision: 3, toDivision: 4 }} />);
    expect(screen.getByText("Bạn xuống Bạc 4")).toBeTruthy();
    expect(document.querySelector("[data-design='H16.rays']")).toBeNull();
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
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("+17 XP · Bạc 3", { description: "Phân số và số thập phân" }));
    expect(toast.warning).toHaveBeenCalledWith("−30 XP · Bạc 3", { description: "Hình học không gian" });
  });

  it("shows the pending move once and acknowledges it", async () => {
    api.loadMyRank.mockResolvedValue({ ...RANKED, pendingMove: PROMOTED });
    renderWithQuery(<RankMoveGate accountId="t3" studentName="Minh Anh" onViewRank={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Để sau" }));
    await waitFor(() => expect(api.acknowledgeRankMove).toHaveBeenCalledWith("m1"));
  });

  it("uses the new frame without pinning it as a choice", async () => {
    api.loadMyRank.mockResolvedValue({ ...RANKED, pendingMove: PROMOTED });
    api.selectFrame.mockClear();
    renderWithQuery(<RankMoveGate accountId="t4" studentName="Minh Anh" onViewRank={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Dùng khung Bạc" }));
    await waitFor(() => expect(api.acknowledgeRankMove).toHaveBeenCalledWith("m1"));
    expect(api.selectFrame).not.toHaveBeenCalled();
  });
});

describe("FramePickerPage (H17)", () => {
  it("saves only after a change and keeps locked frames disabled", async () => {
    renderWithQuery(<FramePickerPage accountId="c1" studentName="Nguyễn Minh Anh" className="Lớp 7A" />);
    expect(await screen.findByText("4 / 9 đã mở · khung đã mở giữ mãi, kể cả khi tụt bậc hay sang khóa mới")).toBeTruthy();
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
