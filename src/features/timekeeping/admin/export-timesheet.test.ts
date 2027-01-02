import { describe, expect, it } from "vitest";

import type { Timesheet } from "../api/timekeeping-types";
import { timesheetAllToRows, timesheetToRows, todayPunchRows } from "./export-timesheet";

const sheet: Timesheet = {
  period: "2026-10",
  rows: [
    { userId: "u1", name: "Nguyễn Văn A", team: "Tổ Toán", days: [{ d: 1, code: "X" }, { d: 2, code: "" }, { d: 3, code: "½" }], work: 1.5, late: 1, leave: 0, kpKc: 0, periods: 12, deductMinutes: 15 },
    { userId: "u2", name: "=HYPERLINK(\"x\")", team: "", days: [{ d: 31, code: "KC" }], work: 0, late: 0, leave: 0, kpKc: 1, periods: 0, deductMinutes: 0 },
  ],
};

describe("timesheetToRows", () => {
  const rows = timesheetToRows(sheet);

  it("gives a header and one row per person, 2 + 31 + 6 columns each", () => {
    expect(rows).toHaveLength(3);
    for (const row of rows) expect(row).toHaveLength(39);
    expect(rows[0].slice(0, 4)).toEqual(["Nhân sự", "Tổ", 1, 2]);
    expect(rows[0].slice(-6)).toEqual(["Công", "Muộn", "Phép", "KP/KC", "Tiết dạy", "Phút trừ"]);
  });

  it("shows off days as empty text and half days as ½, with totals as numbers", () => {
    expect(rows[1].slice(2, 5)).toEqual(["X", "", "½"]);
    expect(rows[1].slice(-6)).toEqual([1.5, 1, 0, 0, 12, 15]);
    expect(rows[2][2 + 30]).toBe("KC");
  });

  it("writes an approved late day as MĐ, so counting M matches the «Muộn» column", () => {
    const [, row] = timesheetToRows({ ...sheet, rows: [{ userId: "u1", days: [{ d: 1, code: "M", excuse: "LATE" }, { d: 2, code: "M" }] }] });
    expect(row.slice(2, 4)).toEqual(["MĐ", "M"]);
  });

  it("neutralises text that a spreadsheet would run as a formula", () => {
    expect(rows[2][0]).toBe("'=HYPERLINK(\"x\")");
  });
});

describe("company standard units", () => {
  it("names them in the work column, quarters kept", () => {
    expect(timesheetToRows({ ...sheet, standardUnits: 22.25 })[0]).toContain("Công (chuẩn 22,25 công)");
    const merged = timesheetAllToRows({ schools: [{ schoolId: "a", standardUnits: 22.5 }, { schoolId: "b", standardUnits: 22.5 }], rows: [] });
    expect(merged[0]).toContain("Công (chuẩn 22,5 công)");
  });
});

describe("today's punches without a site", () => {
  it("name the school instead", () => {
    const rows = todayPunchRows([{ userName: "A", schoolId: "s1" }, { userName: "B", siteName: "Cổng", schoolId: "s1" }], [{ id: "s1", name: "Demo 1" }]);
    expect(rows.slice(1).map((row) => row[1])).toEqual(["Demo 1", "Cổng"]);
  });
});
