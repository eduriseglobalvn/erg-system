import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import ExcelJS from "exceljs";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { saveBlob } from "@/utils/save-blob";
import { timekeepingTeachingApi } from "../../api/timekeeping-teaching-api";
import { TeachingExportDialog } from "./export-dialog";

vi.mock("@/utils/save-blob", () => ({ saveBlob: vi.fn() }));

const people = [
  { label: "An", value: "a", type: "REGULAR" as const },
  { label: "Bình", value: "b", type: "VISITING" as const },
  { label: "Cúc", value: "c", type: "REGULAR" as const },
];
const row = (teacherId: string) => ({ date: "2026-09-07", teacherId, teacherName: teacherId });
const onClose = vi.fn();
let adminExport: ReturnType<typeof vi.spyOn>;

const open = (props: Partial<Parameters<typeof TeachingExportDialog>[0]> = {}) =>
  render(<TeachingExportDialog onClose={onClose} people={people} rosterFailed={false} schoolName="THCS A" schoolId="s1" year={2026} {...props} />);
const chips = () => screen.queryAllByTestId("CancelIcon").map((icon) => icon.parentElement!.textContent);
const chooseType = (name: string) => {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Loại giáo viên" }));
  fireEvent.click(screen.getByRole("option", { name }));
};
const options = () => {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Giáo viên" }));
  return within(screen.getAllByRole("listbox").at(-1)!).getAllByRole("option").map((o) => o.textContent); // the type menu may still be closing
};
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Xuất Excel" }));

describe("TeachingExportDialog", () => {
  beforeEach(() => {
    onClose.mockReset();
    vi.mocked(saveBlob).mockReset();
    adminExport = vi.spyOn(timekeepingTeachingApi, "adminExport").mockResolvedValue({ mainPeriods: [row("a")] });
  });

  it("starts from the page filters and says what the file covers", () => {
    open({ initialType: "VISITING", initialTeacherId: "b" });
    expect(screen.getByRole("combobox", { name: "Loại giáo viên" })).toHaveTextContent("Thỉnh giảng");
    expect(chips()).toEqual(["Bình"]);
    expect(screen.getByText("File gồm cả năm 2026 · THCS A.")).toBeInTheDocument();
    expect(screen.getByText("Không chọn ai = tất cả giáo viên thuộc loại đã chọn.")).toBeInTheDocument();
  });

  it("lists only people of the chosen type and drops those who no longer match", () => {
    open({ initialTeacherId: "a" });
    chooseType("Thỉnh giảng");
    expect(chips()).toEqual([]);
    expect(options()).toEqual(["Bình"]);
  });

  it("asks the server for the type, keeps the chosen teacher and closes after saving", async () => {
    adminExport.mockResolvedValue({ mainPeriods: [row("a"), row("b")] });
    open({ initialType: "VISITING", initialTeacherId: "b" });
    submit();
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(adminExport).toHaveBeenCalledWith(2026, "s1", "VISITING");
    expect(vi.mocked(saveBlob).mock.calls[0]![1]).toBe("cong-tiet-day-binh-2026.xlsx");
  });

  const titleOf = async () => {
    await waitFor(() => expect(saveBlob).toHaveBeenCalled());
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await (vi.mocked(saveBlob).mock.calls[0]![0] as Blob).arrayBuffer());
    return [book.worksheets[0].getCell("A3").value, vi.mocked(saveBlob).mock.calls[0]![1]];
  };
  const pickAll = (...names: string[]) => {
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Giáo viên" }));
    for (const name of names) fireEvent.click(screen.getByRole("option", { name }));
  };

  it.each([
    [["An"], "BẢNG CHI TIẾT TKB GIÁO VIÊN CHÍNH THỨC", "cong-tiet-day-an-2026.xlsx"],
    [["An", "Cúc"], "BẢNG CHI TIẾT TKB GIÁO VIÊN CHÍNH THỨC", "cong-tiet-day-gv-chinh-thuc-2-gv-2026.xlsx"],
    [["An", "Bình"], "BẢNG CHI TIẾT TKB GIÁO VIÊN DẠY THỈNH GIẢNG", "cong-tiet-day-2-gv-2026.xlsx"],
  ])("under «Tất cả» titles %j after the people", async (names, title, file) => {
    adminExport.mockResolvedValue({ mainPeriods: [row("a"), row("b"), row("c")] });
    open();
    pickAll(...names);
    submit();
    expect(await titleOf()).toEqual([title, file]);
  });

  it("does not count a person it cannot name as regular", async () => {
    open({ initialTeacherId: "a", people: [], rosterFailed: true });
    submit();
    expect((await titleOf())[0]).toBe("BẢNG CHI TIẾT TKB GIÁO VIÊN DẠY THỈNH GIẢNG");
  });

  it("still downloads a closed month that has rows but no periods", async () => {
    adminExport.mockResolvedValue({ mainMonths: [{ month: "2026-09", status: "CLOSED", weeks: [{ index: 0, label: "01-04" }], rows: [{ teacherId: "a", teacherName: "An", weekTotals: [1], total: 1 }] }] });
    open();
    submit();
    await waitFor(() => expect(saveBlob).toHaveBeenCalled());
  });

  it("downloads nothing when no period is left", async () => {
    open({ initialTeacherId: "b" });
    submit();
    expect(await screen.findByText("Không có tiết nào để xuất")).toBeInTheDocument();
    expect(saveBlob).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("still exports by type when the teacher list did not load", async () => {
    open({ people: [], rosterFailed: true });
    expect(screen.getByText("Không tải được danh sách giáo viên; vẫn xuất được theo loại.")).toBeInTheDocument();
    chooseType("Chính thức");
    submit();
    await waitFor(() => expect(saveBlob).toHaveBeenCalled());
    expect(adminExport).toHaveBeenCalledWith(2026, "s1", "REGULAR");
    expect(vi.mocked(saveBlob).mock.calls[0]![1]).toBe("cong-tiet-day-gv-chinh-thuc-2026.xlsx");
  });
});
