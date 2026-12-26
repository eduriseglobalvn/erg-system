import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";

import type { TeachingExport, TeachingMonthSheet } from "../../api/timekeeping-teaching-api";
import { buildTeachingWorkbook, teachingSheets } from "./teaching-excel";

const period = (date: string, periodNo: number) => ({ date, weekday: 1, periodNo, sessionPeriod: periodNo, schoolName: "A", from: "07:00:00", to: "07:45:00", className: "10A", level: "THPT", subjectName: "Tin", teacherName: "GV" });
const month = (m: string, weeks: number): TeachingMonthSheet => ({
  month: m,
  weeks: Array.from({ length: weeks }, (_, index) => ({ index, label: `T${index + 1}` })),
  rows: [{ teacherId: "t", teacherName: "GV", weekTotals: Array.from({ length: weeks }, () => 2), total: 2 * weeks }],
});
const base: TeachingExport = {
  year: 2026,
  mainPeriods: [period("2026-09-07", 1), period("2026-09-07", 2), period("2026-10-05", 1)],
  assistantPeriods: [],
  mainMonths: [month("2026-10", 4), month("2026-09", 5), { month: "2026-11", rows: [] }],
  assistantMonths: [month("2026-09", 5)],
};

describe("teachingSheets", () => {
  it("names sheets, skips empty months and omits assistant sheets without assistant periods", () => {
    expect(teachingSheets(base).map((s) => s.name)).toEqual(["Total", "Tháng 09", "Tháng 10"]);
  });

  it("adds Total TG and TG Tháng MM when assistant periods exist", () => {
    const names = teachingSheets({ ...base, assistantPeriods: [period("2026-09-08", 1)] }).map((s) => s.name);
    expect(names).toEqual(["Total", "Tháng 09", "Tháng 10", "Total TG", "TG Tháng 09"]);
  });

  it("writes all 13 columns on every period row without merging (BUG-117)", () => {
    const total = teachingSheets(base)[0];
    expect(total.rows[4]).toHaveLength(13);
    expect(total.rows[6].slice(0, 4)).toEqual([2026, 9, 7, 2]);
    expect(total.merges.some((m) => m.e.r > m.s.r)).toBe(false);
    expect(total.rows).toHaveLength(5 + 3);
    expect(total.rows.flat().join()).not.toContain("Tổng cộng");
  });

  it("sizes month columns by the number of weeks", () => {
    const [, sep, oct] = teachingSheets(base);
    expect(sep.rows[3]).toHaveLength(5 + 5 + 3);
    expect(oct.rows[3]).toHaveLength(5 + 4 + 3);
    expect(sep.rows.at(-1)?.slice(5, 10)).toEqual([2, 2, 2, 2, 2]);
  });
});

describe("the downloaded file, opened again", () => {
  it("writes sessionPeriod in the Tiết column, rows sorted by day", async () => {
    const rows = [{ ...period("2026-09-08", 7), sessionPeriod: 2 }, { ...period("2026-09-07", 1), sessionPeriod: 1 }];
    const total = (await buildTeachingWorkbook({ mainPeriods: rows })).getWorksheet("Total")!;
    expect([total.getCell("E5").value, total.getCell("E6").value, total.getCell("C6").value, total.getCell("C7").value]).toEqual(["Tiết", 1, 7, 8]);
  });

  const open = async () => {
    const built = await buildTeachingWorkbook(base);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await built.xlsx.writeBuffer());
    return book;
  };

  it("keeps the sheets and titles the Total sheet as the sample", async () => {
    const book = await open();
    expect(book.worksheets.map((s) => s.name)).toEqual(["Total", "Tháng 09", "Tháng 10"]);
    const total = book.getWorksheet("Total")!;
    expect([1, 2, 3].map((r) => total.getCell(r, 1).value)).toEqual(["CTY TNHH EDURISE GLOBAL", "TRUNG TÂM TIN HỌC ERG", "BẢNG CHI TIẾT TKB GIÁO VIÊN DẠY THỈNH GIẢNG"]);
    expect(total.model.merges).toEqual(expect.arrayContaining(["A1:F1", "A2:F2", "A3:L3"]));
    expect(total.getCell("A1").font).toMatchObject({ bold: true, name: "Cambria" });
  });

  it("has a filtered, frozen, styled header on row 5 and data from row 6", async () => {
    const total = (await open()).getWorksheet("Total")!;
    expect(total.getCell("A5").value).toBe("Năm");
    expect(total.getRow(6).height).toBe(22.5);
    expect(total.getCell("M5").value).toBe("Giáo viên");
    expect(total.autoFilter).toBe("A5:M8");
    expect(total.views[0]).toMatchObject({ state: "frozen", ySplit: 5 });
    expect(total.getCell("A5").font).toMatchObject({ bold: true });
    expect(total.getCell("A5").fill).toMatchObject({ pattern: "solid" });
    expect((total.getRow(6).values as unknown[]).slice(1, 9)).toEqual([2026, 9, 7, 2, 1, "A", "7h00", "7h45"]);
  });

  it("borders the cells, bands every other row and aligns text columns left", async () => {
    const total = (await open()).getWorksheet("Total")!;
    expect(total.getCell("J6").border).toMatchObject({ top: { style: "thin" }, left: { style: "thin" } });
    expect(total.getCell("A7").fill).toMatchObject({ pattern: "solid" });
    expect(total.getCell("A6").fill).not.toMatchObject({ pattern: "solid" });
    expect(total.getCell("F6").alignment.horizontal).toBe("left");
    expect(total.getCell("A6").alignment.horizontal).toBe("center");
    expect(total.getColumn(12).width).toBeGreaterThan(total.getColumn(13).width!);
  });

  it("uses the sample's colours, sizes and widths, with no gridlines or total row", async () => {
    const total = (await open()).getWorksheet("Total")!;
    expect(total.rowCount).toBe(8);
    expect(total.views[0]).toMatchObject({ showGridLines: false });
    expect(total.getCell("A1").font).toMatchObject({ size: 16, color: { argb: "FF002060" } });
    expect(total.getCell("A5").font).toMatchObject({ size: 16, color: { argb: "FFFFFFFF" } });
    expect(total.getCell("A5").fill).toMatchObject({ fgColor: { argb: "FF626E7A" } });
    expect(total.getCell("A6").font).toMatchObject({ size: 14 });
    expect(total.getCell("A7").fill).toMatchObject({ fgColor: { argb: "FFF6F8F9" } });
    expect([1, 6, 12, 13].map((i) => total.getColumn(i).width)).toEqual([8.9, 17.9, 47.9, 22.3]);
  });
});
