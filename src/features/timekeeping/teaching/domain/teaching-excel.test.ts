import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";

import type { TeachingExport, TeachingMonthSheet } from "../../api/timekeeping-teaching-api";
import { buildTeachingWorkbook, filterTeachers, teachingFileName } from "./teaching-excel";
import { teachingSheets } from "./teaching-excel-sheets";

const period = (date: string, periodNo: number) => ({ date, weekday: 1, periodNo, sessionPeriod: periodNo, schoolName: "A", from: "07:00:00", to: "07:45:00", className: "10A", level: "THPT", subjectName: "Tin", teacherName: "GV" });
const TODAY = "2026-10-15";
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
    expect(teachingSheets(base, TODAY).map((s) => s.name)).toEqual(["Total", "Tháng 09", "Tháng 10"]);
  });

  it("adds the assistant sheets when assistant periods exist", () => {
    const names = teachingSheets({ ...base, assistantPeriods: [period("2026-09-08", 1)] }, TODAY).map((s) => s.name);
    expect(names).toEqual(["Total", "Tháng 09", "Tháng 10", "Total Trợ giảng", "Trợ giảng Tháng 09"]);
  });

  it("writes all 13 columns on every period row without merging (BUG-117)", () => {
    const total = teachingSheets(base, TODAY)[0];
    expect(total.rows[4]).toHaveLength(13);
    expect(total.rows[6].slice(0, 4)).toEqual([2026, 9, 7, 2]);
    expect(total.merges.some((m) => m.e.r > m.s.r)).toBe(false);
    expect(total.rows).toHaveLength(5 + 3);
    expect(total.rows.flat().join()).not.toContain("Tổng cộng");
  });

});

describe("the downloaded file, opened again", () => {
  it("writes sessionPeriod in the Tiết column, rows sorted by day", async () => {
    const rows = [{ ...period("2026-09-08", 7), sessionPeriod: 2 }, { ...period("2026-09-07", 1), sessionPeriod: 1 }];
    const total = (await buildTeachingWorkbook({ mainPeriods: rows }, TODAY)).getWorksheet("Total")!;
    expect([total.getCell("E5").value, total.getCell("E6").value, total.getCell("C6").value, total.getCell("C7").value]).toEqual(["Tiết", 1, 7, 8]);
  });

  const open = async () => {
    const built = await buildTeachingWorkbook(base, TODAY);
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
    expect([1, 6, 12, 13].map((i) => total.getColumn(i).width)).toEqual([11.9, 23.9, 63.9, 29.7]);
    expect([1, 2, 3, 4].map((r) => total.getRow(r).height)).toEqual([20.25, 20.25, 20.25, 20.25]);
  });
});

describe("month sheets, laid out as the sample", () => {
  const weeks = (ranges: [string, string][]) => ranges.map(([label, from], index) => ({ index, label, from }));
  const sep: TeachingMonthSheet = {
    month: "2026-09",
    weeks: weeks([["01-04", "2026-09-01"], ["07-11", "2026-09-07"], ["14-18", "2026-09-14"], ["21-25", "2026-09-21"], ["28-30", "2026-09-28"]]),
    rows: [{ teacherId: "t", teacherName: "Cô An", schoolName: "THCS A", subjectName: "Tin", classNames: "6A1, 6A2", weekTotals: [0, 2, 2, 4, 2], total: 10 }],
  };
  const oct: TeachingMonthSheet = {
    month: "2026-10",
    weeks: weeks([["01-02", "2026-10-01"], ["05-09", "2026-10-05"], ["12-16", "2026-10-12"], ["19-23", "2026-10-19"], ["26-31", "2026-10-26"]]),
    rows: [{ teacherId: "t", teacherName: "Cô An", weekTotals: [2, 0, 2, 0, 0], total: 4 }],
  };
  const open = async (data: TeachingExport) => {
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await (await buildTeachingWorkbook(data, TODAY)).xlsx.writeBuffer());
    return book;
  };

  it("writes titles, a two-row header, formulas, blanks for future weeks and the signature", async () => {
    const book = await open({ mainMonths: [sep, oct] });
    const [first, second] = [book.getWorksheet("Tháng 09")!, book.getWorksheet("Tháng 10")!];
    expect(["A1", "A2", "A3", "A4", "A6", "F6", "F7", "K6", "L6", "J10", "J11"].map((a) => first.getCell(a).value)).toEqual([
      "CTY TNHH EDURISE GLOBAL", "TRUNG TÂM TIN HỌC ERG", "BẢNG THỐNG KÊ SỐ TIẾT GIÁO VIÊN DẠY THỈNH GIẢNG", "(Từ ngày 01/09/2026 đến 30/09/2026)",
      "Stt", "Tháng 09", "01-04", "Tổng số tiết", "Ghi chú", "Giáo viên thỉnh giảng", "(Ký tên)",
    ]);
    expect(first.model.merges).toEqual(expect.arrayContaining(["A1:C1", "A2:C2", "A3:L3", "A4:L4", "A6:A7", "F6:J6", "K6:K7", "L6:L7", "J10:L10", "J11:L11"]));
    expect(first.getCell("K8").value).toEqual({ formula: "SUM(F8:J8)", result: 10 });
    expect([first.getCell("F8").value, second.getCell("J8").value, second.getCell("G8").value]).toEqual([0, null, 0]);
    expect(first.getCell("E8").value).toBe("6A1; 6A2");
    expect(first.pageSetup).toMatchObject({ orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75 } });
  });

  it("styles it as the sample", async () => {
    const ws = (await open({ mainMonths: [sep] })).getWorksheet("Tháng 09")!;
    expect(ws.views[0]).toMatchObject({ showGridLines: false });
    expect(ws.getCell("A3").font).toMatchObject({ size: 16, bold: true, name: "Cambria", color: { argb: "FF002060" } });
    expect(ws.getCell("A4").font).toMatchObject({ size: 12, italic: true });
    expect(ws.getCell("A6").font).toMatchObject({ size: 14, bold: true });
    expect(ws.getCell("A6").fill).not.toMatchObject({ pattern: "solid" });
    expect(ws.getCell("F7").numFmt).toBe("@");
    expect(ws.getCell("B8").font).toMatchObject({ size: 13 });
    expect(ws.getCell("B8").border).toMatchObject({ top: { style: "thin" }, bottom: { style: "thin" } });
    expect([ws.getCell("A8").alignment.horizontal, ws.getCell("B8").alignment.horizontal, ws.getCell("E8").alignment.wrapText]).toEqual(["center", "left", true]);
    expect(Array.from({ length: 12 }, (_, i) => ws.getColumn(i + 1).width)).toEqual([11.6, 32.4, 33.1, 20.4, 40.5, 11.6, 11.6, 11.6, 11.6, 11.6, 17.1, 11.7]);
    expect([ws.getRow(1).height, ws.getRow(8).height]).toEqual([20.25, 20.25]);
  });

  it("shrinks to four weeks and grows rows that would hide classes", async () => {
    const feb: TeachingMonthSheet = {
      month: "2027-02",
      weeks: weeks([["01-05", "2027-02-01"], ["08-12", "2027-02-08"], ["15-19", "2027-02-15"], ["22-26", "2027-02-22"]]),
      rows: [{ teacherId: "t", teacherName: "=1+1", classNames: "10A4, 10A6, 10A8, 10A9, 10A10, 10A11, 10A12, 10A13, 10A14", weekTotals: [1, 1, 1, 1], total: 4 }],
    };
    const ws = (await open({ mainMonths: [feb] })).getWorksheet("Tháng 02")!;
    expect(ws.model.merges).toEqual(expect.arrayContaining(["F6:I6", "A3:K3", "I10:K10"]));
    expect(ws.getCell("J8").value).toEqual({ formula: "SUM(F8:I8)", result: 4 });
    expect(ws.getCell("K6").value).toBe("Ghi chú");
    // Nine classes fit two lines of the widened column, as the sample.
    expect(ws.getRow(8).height).toBe(40.5);
    expect(ws.getCell("C8").value).toBe("'=1+1");
  });

  it("grows a row for a note in the sample's narrow column, up to what Excel allows", async () => {
    const noted = (note: string): TeachingMonthSheet => ({ month: "2026-09", weeks: weeks([["01-04", "2026-09-01"]]), rows: [{ teacherId: "t", teacherName: "GV", note, weekTotals: [1], total: 1 }] });
    const height = async (note: string) => (await open({ mainMonths: [noted(note)] })).getWorksheet("Tháng 09")!.getRow(8).height;
    expect(await height("8A4; 8A5 (Chỉ tuần đầu)")).toBe(60.75);
    expect(await height("x".repeat(1000))).toBe(409);
  });

  it("makes every data row of a tab as tall as its longest class list; a long note raises only its own row", async () => {
    const row = (classNames: string, note = "") => ({ teacherId: "t", teacherName: "GV", classNames, note, weekTotals: [1], total: 1 });
    const many = "10A4, 10A6, 10A8, 10A9, 10A10, 10A11, 10A12, 10A13, 10A14";
    const heights = async (rows: ReturnType<typeof row>[]) => {
      const ws = (await open({ mainMonths: [{ month: "2026-09", weeks: weeks([["01-04", "2026-09-01"]]), rows }] })).getWorksheet("Tháng 09")!;
      return rows.map((_, i) => ws.getRow(8 + i).height);
    };
    expect(await heights([row("6A1"), row(many), row("6A2")])).toEqual([40.5, 40.5, 40.5]);
    expect(await heights([row("6A1"), row("6A2")])).toEqual([20.25, 20.25]);
    expect(await heights([row("6A1"), row("6A2", "8A4; 8A5 (Chỉ tuần đầu)")])).toEqual([20.25, 60.75]);
  });

  it("borders the Total header in the header slate, as the sample's table style, and the data in black", async () => {
    const total = (await open({})).getWorksheet("Total")!;
    expect(total.getCell("A5").border.top).toEqual({ style: "thin", color: { argb: "FF626E7A" } });
  });

  it("has no confirmation column, deadline strip or total row, and signs as assistant on assistant sheets", async () => {
    const book = await open({ mainMonths: [sep], assistantPeriods: [period("2026-09-08", 1)], assistantMonths: [sep] });
    const text = book.worksheets.map((s) => JSON.stringify(s.getSheetValues())).join();
    for (const gone of ["GV xác nhận", "Quyền Trưởng phòng", "Tổng cộng"]) expect(text).not.toContain(gone);
    const tg = book.getWorksheet("Trợ giảng Tháng 09")!;
    expect([tg.getCell("A3").value, tg.getCell("J10").value]).toEqual(["BẢNG THỐNG KÊ SỐ TIẾT TRỢ GIẢNG DẠY THỈNH GIẢNG", "Trợ giảng thỉnh giảng"]);
  });
});

describe("choosing whom to export", () => {
  const of = (teacherId: string, date: string) => ({ ...period(date, 1), teacherId, teacherName: teacherId });
  const sheetOf = (m: string, ids: string[]): TeachingMonthSheet => ({ ...month(m, 2), rows: ids.map((teacherId) => ({ teacherId, teacherName: teacherId, weekTotals: [1, 2], total: 3 })) });
  const both: TeachingExport = {
    mainPeriods: [of("a", "2026-09-07"), of("b", "2026-09-08"), of("b", "2026-10-05")],
    assistantPeriods: [of("a", "2026-09-09")],
    mainMonths: [sheetOf("2026-09", ["a", "b"]), sheetOf("2026-10", ["b"])],
    assistantMonths: [sheetOf("2026-09", ["a"])],
  };

  it("keeps only the chosen people in periods and months of both roles, numbered again", () => {
    const sheets = teachingSheets(filterTeachers(both, ["b"]), TODAY);
    expect(sheets.map((s) => s.name)).toEqual(["Total", "Tháng 09", "Tháng 10"]);
    expect(sheets[0].rows).toHaveLength(5 + 2);
    expect(sheets[1].rows[7].slice(0, 3)).toEqual([1, "", "b"]);
    expect(sheets[1].rows[7][7]).toEqual({ formula: "SUM(F8:G8)", result: 3 });
    expect(teachingSheets(filterTeachers(both, ["a"]), TODAY).map((s) => s.name)).toEqual(["Total", "Tháng 09", "Total Trợ giảng", "Trợ giảng Tháng 09"]);
  });

  it("leaves everything when nobody is chosen", () => {
    expect(filterTeachers(both, [])).toEqual(both);
  });

  it.each([
    [undefined, ["Thỉnh Giảng", "Đỗ An"], "cong-tiet-day-2-gv-2026.xlsx"],
    [undefined, [], "cong-tiet-day-tat-ca-gv-2026.xlsx"],
    ["REGULAR", [], "cong-tiet-day-gv-chinh-thuc-2026.xlsx"],
    ["VISITING", [], "cong-tiet-day-gv-thinh-giang-2026.xlsx"],
    ["VISITING", ["Đỗ Thị Ánh (Đà Nẵng)"], "cong-tiet-day-do-thi-anh-da-nang-2026.xlsx"],
  ] as const)("names the file for %s %j", (type, names, expected) => {
    expect(teachingFileName(2026, type, names)).toBe(expected);
  });

  it.each([
    [undefined, "GIÁO VIÊN DẠY THỈNH GIẢNG", "Giáo viên thỉnh giảng", "TRỢ GIẢNG DẠY THỈNH GIẢNG", "Trợ giảng thỉnh giảng"],
    ["VISITING", "GIÁO VIÊN DẠY THỈNH GIẢNG", "Giáo viên thỉnh giảng", "TRỢ GIẢNG DẠY THỈNH GIẢNG", "Trợ giảng thỉnh giảng"],
    ["REGULAR", "GIÁO VIÊN CHÍNH THỨC", "Giáo viên chính thức", "TRỢ GIẢNG CHÍNH THỨC", "Trợ giảng chính thức"],
  ] as const)("titles and signs for %s", (type, main, signer, assistant, assistantSigner) => {
    const sheets = teachingSheets(filterTeachers(both, ["a"]), TODAY, type);
    expect(sheets.map((s) => s.rows[2][0])).toEqual([`BẢNG CHI TIẾT TKB ${main}`, `BẢNG THỐNG KÊ SỐ TIẾT ${main}`, `BẢNG CHI TIẾT TKB ${assistant}`, `BẢNG THỐNG KÊ SỐ TIẾT ${assistant}`]);
    expect([sheets[1], sheets[3]].map((s) => s.rows.at(-2)!.find(Boolean))).toEqual([signer, assistantSigner]);
  });
});

describe("sheets when one side has nothing", () => {
  const closed: TeachingMonthSheet = { ...month("2026-09", 2), status: "CLOSED" };

  it("skips the empty main Total when only assistant periods are left", () => {
    expect(teachingSheets({ assistantPeriods: [period("2026-09-08", 1)], assistantMonths: [closed] }, TODAY).map((s) => s.name)).toEqual(["Total Trợ giảng", "Trợ giảng Tháng 09"]);
  });

  it("keeps the month tabs of a closed month that has no period rows left", () => {
    expect(teachingSheets({ mainMonths: [closed] }, TODAY).map((s) => s.name)).toEqual(["Total", "Tháng 09"]);
    expect(teachingSheets({ assistantMonths: [closed] }, TODAY).map((s) => s.name)).toEqual(["Total", "Trợ giảng Tháng 09"]);
  });
});
