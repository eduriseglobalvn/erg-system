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

  it("offers to reopen a closed month", () => {
    renderCard({ canClose: true, data: sheet("CLOSED") });
    expect(screen.queryByRole("button", { name: "Chốt tháng 10" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mở lại tháng 10" })).toBeEnabled();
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
  const period = (patch: object) => ({ date: "2026-11-09", weekday: 1, periodNo: 7, sessionPeriod: 2, schoolName: "THCS A", from: "09:30:00", to: "10:15:00", className: "6A1", schoolLevel: 2, subjectName: "Tin", lessonContent: "Bài 1", teacherName: "An", ...patch });
  const dataRows = () => screen.getAllByRole("row").slice(1, -1).map((r) => within(r).getAllByRole("cell").map((c) => c.textContent));

  it("has the 13 columns of the sample, in order", () => {
    render(<TotalSheet data={{ rows: [period({})], total: 1 }} onPage={() => undefined} role="MAIN" />);
    expect(screen.getAllByRole("columnheader").map((c) => c.textContent)).toEqual(["Năm", "Tháng", "Ngày", "Thứ", "Tiết", "Trường", "Từ", "Đến", "Lớp", "Cấp", "Môn", "Nội dung giảng dạy", "Giáo viên"]);
  });

  it("writes every value on every row, in the server's order, with no merged cell", () => {
    render(<TotalSheet data={{ rows: [period({ schoolName: "THCS B" }), period({ weekday: 7 })], total: 2 }} onPage={() => undefined} role="MAIN" />);
    expect(dataRows()).toEqual([
      ["2026", "11", "9", "2", "2", "THCS B", "9h30", "10h15", "6A1", "2", "Tin", "Bài 1", "An"],
      ["2026", "11", "9", "CN", "2", "THCS A", "9h30", "10h15", "6A1", "2", "Tin", "Bài 1", "An"],
    ]);
    expect(document.querySelector("[rowspan]")).toBeNull();
    expect(screen.getByText("BẢNG CHI TIẾT TKB GIÁO VIÊN")).toBeInTheDocument();
    expect(screen.getByText("1 buổi dạy · 2 tiết")).toBeInTheDocument();
    expect(screen.getByText("Tổng cộng")).toBeInTheDocument();
  });

  it("asks the server for the next page", () => {
    const onPage = vi.fn();
    render(<TotalSheet data={{ rows: [period({})], page: 0, size: 100, total: 101 }} onPage={onPage} role="MAIN" />);
    fireEvent.click(screen.getByRole("button", { name: /next page/i }));
    expect(onPage).toHaveBeenCalledWith(1);
  });

  it("retitles for the assistant table", () => {
    render(<TotalSheet data={{ rows: [], total: 0 }} onPage={() => undefined} role="ASSISTANT" />);
    expect(screen.getByText("BẢNG CHI TIẾT TKB TRỢ GIẢNG")).toBeInTheDocument();
  });
});

describe("MonthSheet", () => {
  it("merges the school cell over its teachers and ends with the signing box", () => {
    const data: TeachingMonthSheet = {
      status: "COLLECTING", weeks: [{ index: 1, label: "01-04", from: "2020-10-01", to: "2020-10-04" }],
      rows: [
        { teacherId: "a", schoolName: "THCS A", teacherName: "An", classNames: "6A10, 6A4", weekTotals: [2], total: 2, confirmation: { status: "CONFIRMED", confirmedAt: "2020-11-16T03:00:00Z" } },
        { teacherId: "b", schoolName: "THCS A", teacherName: "Bình", weekTotals: [0], total: 0 },
      ],
    };
    render(<MonthSheet data={data} month="2020-10" onOpenTeacher={() => undefined} role="MAIN" />);
    expect(screen.getAllByText("THCS A")).toHaveLength(1);
    expect(screen.getByText("01–04")).toBeInTheDocument();
    expect(screen.getByText("6A4; 6A10")).toBeInTheDocument();
    expect(screen.getByText("Chờ GV")).toBeInTheDocument();
    expect(screen.getByText("(Ký tên)")).toBeInTheDocument();
  });
});

describe("MyPeriodsList («Xem từng tiết»)", () => {
  it("signs as assistant on the assistant table", () => {
    render(<MonthSheet data={{ weeks: [], rows: [{ teacherId: "t1", teacherName: "An", total: 1 }] }} month="2020-10" onOpenTeacher={() => undefined} role="ASSISTANT" />);
    expect(screen.getByText("Trợ giảng", { selector: "div" })).toBeInTheDocument();
  });

  it("loads one server page at a time", async () => {
    const spy = vi.spyOn(timekeepingTeachingApi, "myPeriods").mockImplementation(async (_month, _role, page) => ({
      page, size: 1, total: 2, rows: [{ date: "2026-11-09", weekday: 1, periodNo: page + 1, className: `6A${page + 1}` }],
    }));
    render(<QueryClientProvider client={new QueryClient()}><MyPeriodsList closed={false} month="2026-11" open /></QueryClientProvider>);
    expect(await screen.findByText("6A1")).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: /next page/i }));
    expect(await screen.findByText("6A2")).toBeInTheDocument();
  });
});
