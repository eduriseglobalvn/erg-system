import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { TimesheetAll } from "../api/timekeeping-types";
import { timesheetAllToRows } from "./export-timesheet";
import { TimesheetAllView } from "./timesheet-all-view";

const DATA: TimesheetAll = {
  period: "2026-11",
  schools: [
    { schoolId: "a", name: "THCS A", stage: "LOCKED", people: 2, standardDays: 21 },
    { schoolId: "b", name: "THCS B", stage: "REVIEW", people: 1, standardDays: 21 },
  ],
  rows: [
    {
      userId: "u1", name: "Nguyễn Văn A", employeeCode: "NV01", team: "Tổ Tin", work: 20, late: 2, leave: 1, kpKc: 0, periods: 51, assistantPeriods: 4, deductMinutes: 15,
      schools: [
        { schoolId: "a", work: 14, late: 2, leave: 1, kpKc: 0, periods: 15, assistantPeriods: 0, deductMinutes: 15 },
        { schoolId: "b", work: 6, late: 0, leave: 0, kpKc: 0, periods: 36, assistantPeriods: 4, deductMinutes: 0 },
      ],
    },
    { userId: "u2", name: "Lê Thị B", work: 21, late: 0, leave: 0, kpKc: 0, periods: 0, assistantPeriods: 0, deductMinutes: 0, schools: [{ schoolId: "a", work: 21, late: 0, leave: 0, kpKc: 0, periods: 0, assistantPeriods: 0, deductMinutes: 0 }] },
  ],
};

describe("TimesheetAllView", () => {
  it("shows one row per person with totals, school chips for people of several schools, and no write action", () => {
    render(<TimesheetAllView data={DATA} onOpenSchool={vi.fn()} />);
    const table = screen.getByRole("table", { name: "Bảng công gộp tháng 2026-11" });
    const [, first, second] = within(table).getAllByRole("row");
    expect(within(table).getAllByRole("row")).toHaveLength(3);
    expect(within(first).getByRole("rowheader")).toHaveTextContent("Nguyễn Văn A");
    expect(within(first).getByText("THCS A")).toBeInTheDocument();
    expect(within(first).getByText("THCS B")).toBeInTheDocument();
    expect(within(first).getByText("51")).toBeInTheDocument();
    expect(within(second).queryByRole("button")).toBeNull(); // one school: nothing to expand
    expect(screen.getByRole("note")).toHaveTextContent("Chế độ xem gộp, chỉ đọc. Chốt kỳ thực hiện ở từng cơ sở.");
    expect(screen.queryByRole("button", { name: /^(chốt|khoá|mở lại)/i })).toBeNull();
    expect(getComputedStyle(within(table).getByRole("columnheader", { name: "Nhân sự" })).position).toBe("sticky");
    expect(within(table).getByRole("columnheader", { name: "Tiết dạy" })).toHaveAttribute("title", expect.stringContaining("Công tiết dạy"));
  });

  it("expands a person into one row per school with that school's stage", () => {
    render(<TimesheetAllView data={DATA} onOpenSchool={vi.fn()} />);
    const table = screen.getByRole("table");
    fireEvent.click(within(table).getByRole("button", { name: "Xem theo cơ sở: Nguyễn Văn A" }));
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(5);
    expect(within(rows[2]).getByRole("rowheader")).toHaveTextContent("THCS AĐã khoá");
    expect(within(rows[3]).getByRole("rowheader")).toHaveTextContent("THCS BChờ chốt");
    expect(within(rows[3]).getByText("36")).toBeInTheDocument();
  });

  it("gives each school a card with its stage and head count that opens the school's own sheet", () => {
    const onOpenSchool = vi.fn();
    render(<TimesheetAllView data={DATA} onOpenSchool={onOpenSchool} />);
    const strip = screen.getByRole("list", { name: "Trạng thái kỳ theo cơ sở" });
    expect(within(strip).getAllByRole("listitem")).toHaveLength(2);
    fireEvent.click(within(strip).getByRole("button", { name: /THCS B: Chờ chốt, 1 nhân sự/ }));
    expect(onOpenSchool).toHaveBeenCalledWith("b");
  });
});

describe("timesheetAllToRows", () => {
  const rows = timesheetAllToRows(DATA);

  it("writes a «Tổng» row plus a row per school for people of several schools, one row otherwise", () => {
    expect(rows.map((row) => row[3])).toEqual(["Cơ sở", "Tổng", "THCS A", "THCS B", "THCS A"]);
    expect(rows[1]).toEqual(["Nguyễn Văn A", "NV01", "Tổ Tin", "Tổng", 20, 2, 1, 0, 51, 4, 15]);
  });

  it("keeps the per-school teaching periods adding up to the person's total", () => {
    const periods = rows[0].indexOf("Tiết dạy");
    expect(Number(rows[2][periods]) + Number(rows[3][periods])).toBe(rows[1][periods]);
  });
});
