import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { TeachingMonthSheet } from "../../api/timekeeping-teaching-api";
import { timekeepingTeachingApi } from "../../api/timekeeping-teaching-api";
import { MonthCloseButton, MonthStatusStrip } from "./month-close-card";
import { MonthSheet } from "./month-sheet";
import { MyPeriodsList } from "./my-periods-list";
import { TotalSheet } from "./total-sheet";

const sheet = (status: string): TeachingMonthSheet => ({ status, confirmedCount: 1, teacherCount: 2, weeks: [], rows: [{ teacherId: "t1", total: 5 }] });
const renderCard = (props: { canClose: boolean; data: TeachingMonthSheet }) =>
  render(<QueryClientProvider client={new QueryClient()}><MonthCloseButton {...props} month="2026-10" /></QueryClientProvider>);

describe("MonthCloseButton", () => {
  it("locks the close button until every teacher has confirmed", () => {
    renderCard({ canClose: true, data: sheet("COLLECTING") });
    expect(screen.getByRole("button", { name: "Chốt tháng 10" })).toBeDisabled();
  });

  it("shows who confirmed and the progress line in the strip", () => {
    render(<MonthStatusStrip data={sheet("COLLECTING")} month="2026-10" />);
    expect(screen.getByText("1/2")).toBeInTheDocument();
    expect(screen.getByText("Đã xác nhận 1/2 · còn 1 chờ GV")).toBeInTheDocument();
  });

  it("keeps a closed month visible but disabled", () => {
    renderCard({ canClose: true, data: sheet("CLOSED") });
    expect(screen.getByRole("button", { name: "Đã chốt tháng 10" })).toBeDisabled();
  });

  it("enables it when READY and hides it for someone without timekeeping.manage", () => {
    const { unmount } = renderCard({ canClose: true, data: sheet("READY") });
    expect(screen.getByRole("button", { name: "Chốt tháng 10" })).toBeEnabled();
    unmount();
    renderCard({ canClose: false, data: sheet("READY") });
    expect(screen.queryByRole("button", { name: "Chốt tháng 10" })).not.toBeInTheDocument();
  });
});

describe("TotalSheet", () => {
  const period = (patch: object) => ({ date: "2026-11-09", weekday: 1, periodNo: 1, schoolName: "THCS A", className: "6A1", teacherName: "An", ...patch });
  const column = (index: number) => screen.getAllByRole("row", { hidden: true }).slice(1).map((r) => within(r).getAllByRole("cell", { hidden: true })[index].textContent);

  it("shows the sample's titles and repeats every value on every row", () => {
    render(<TotalSheet role="MAIN" rows={[period({}), period({ periodNo: 2 })]} />);
    expect(screen.getByText("BẢNG CHI TIẾT TKB GIÁO VIÊN DẠY THỈNH GIẢNG")).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader")).toHaveLength(13);
    expect(screen.getAllByRole("button", { name: /^Lọc / })).toHaveLength(13);
    expect(column(1)).toEqual(["11", "11"]);
    expect(screen.getByText("2 tiết")).toBeInTheDocument();
    expect(screen.queryByText(/Tổng cộng/)).not.toBeInTheDocument();
  });

  it("orders the rows by school, then teacher, then day", () => {
    render(<TotalSheet role="MAIN" rows={[period({ schoolName: "THCS B", className: "1" }), period({ date: "2026-11-10", className: "2" }), period({ className: "3" })]} />);
    expect(column(8)).toEqual(["3", "2", "1"]);
  });

  it("shows sessionPeriod in the Tiết column", () => {
    render(<TotalSheet role="MAIN" rows={[period({ periodNo: 7, sessionPeriod: 2 })]} />);
    expect(column(4)).toEqual(["2"]);
  });

  it("retitles for the assistant table", () => {
    render(<TotalSheet role="ASSISTANT" rows={[]} />);
    expect(screen.getByText("BẢNG CHI TIẾT TKB TRỢ GIẢNG DẠY THỈNH GIẢNG")).toBeInTheDocument();
  });

  it("filters by a column using values from every page, not only the first 100 rows", () => {
    const rows = [...Array.from({ length: 100 }, () => period({})), period({ className: "9Z9" })];
    render(<TotalSheet role="MAIN" rows={rows} />);
    fireEvent.click(screen.getByRole("button", { name: "Lọc Lớp" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "6A1" }));
    expect(column(8)).toEqual(["9Z9"]);
    expect(screen.getByText("1 tiết")).toBeInTheDocument();
  });

  it("says so when the column filters leave nothing", () => {
    render(<TotalSheet role="MAIN" rows={[period({})]} />);
    fireEvent.click(screen.getByRole("button", { name: "Lọc Lớp" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "6A1" }));
    expect(screen.getByText("Không có tiết nào khớp bộ lọc cột")).toBeInTheDocument();
  });
});

describe("MonthSheet", () => {
  const data: TeachingMonthSheet = {
    status: "COLLECTING",
    weeks: [{ index: 1, label: "01-04", from: "2020-10-01", to: "2020-10-04" }, { index: 2, label: "05-09", from: "2999-01-01", to: "2999-01-07" }],
    rows: [
      { teacherId: "a", schoolName: "THCS A", teacherName: "An", classNames: "6A1, 6A2", weekTotals: [2, 0], total: 2, confirmation: { status: "CONFIRMED", confirmedAt: "2020-11-16T03:00:00Z" } },
      { teacherId: "b", schoolName: "THCS A", teacherName: "Bình", weekTotals: [0, 0], total: 0 },
    ],
  };

  it("reads as the sample: school on every row, 0 for a past week, blank for a week to come, no total row", () => {
    render(<MonthSheet data={data} month="2020-10" onOpenTeacher={() => undefined} role="MAIN" />);
    expect(screen.getByRole("heading", { name: "BẢNG THỐNG KÊ SỐ TIẾT GIÁO VIÊN DẠY THỈNH GIẢNG" })).toBeInTheDocument();
    expect(screen.getAllByText("THCS A")).toHaveLength(2);
    expect(screen.getByText("01-04")).toBeInTheDocument();
    expect(screen.getByText("6A1; 6A2")).toBeInTheDocument();
    const cells = within(screen.getAllByRole("row")[3]).getAllByRole("cell").map((c) => c.textContent);
    expect(cells.slice(5, 8)).toEqual(["0", "", "0"]);
    expect(screen.queryByText(/Tổng cộng|Quyền Trưởng phòng/)).not.toBeInTheDocument();
    expect(screen.getByText("Chờ GV")).toBeInTheDocument();
    expect(screen.getByText("Giáo viên thỉnh giảng")).toBeInTheDocument();
    expect(screen.getByText("(Ký tên)")).toBeInTheDocument();
  });

  it("keeps the teacher link and signs as assistant", () => {
    const open = vi.fn();
    render(<MonthSheet data={data} month="2020-10" onOpenTeacher={open} role="ASSISTANT" />);
    fireEvent.click(screen.getByRole("button", { name: "Bình" }));
    expect(open).toHaveBeenCalledWith("b");
    expect(screen.getByText("Trợ giảng thỉnh giảng")).toBeInTheDocument();
  });
});

describe("MyPeriodsList («Xem từng tiết»)", () => {
  it("loads every page of the month into the same sheet", async () => {
    const spy = vi.spyOn(timekeepingTeachingApi, "myPeriods").mockImplementation(async (_month, _role, page) => ({
      page, size: 1, total: 2, rows: [{ date: "2026-11-09", weekday: 1, periodNo: page + 1, className: `6A${page + 1}` }],
    }));
    render(<QueryClientProvider client={new QueryClient()}><MyPeriodsList closed={false} month="2026-11" open /></QueryClientProvider>);
    expect(await screen.findByText("2 tiết")).toBeInTheDocument();
    expect(screen.getByText("6A2")).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
