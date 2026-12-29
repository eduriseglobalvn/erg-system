import { describe, expect, it } from "vitest";

import type { GradableProperty } from "@/features/lms/office-exams/catalog/office-catalog";
import { boldQuoted, rankSuggestions, fillPath, fillSlots, parseLength, plainLabel, slotFilled, matchProperty, openSuggestions, parseExamText, parseValue, projectNumberOf, sayCheck, slotsOf, colorFromOffice, colorToOffice, fileProblem, gapsOf, matchFiles, searchCommands } from "@/features/lms/office-exams/office-exam-rules";

const catalog: GradableProperty[] = [
  { group: "Đoạn văn", path: "Paragraphs({n}).Range.Font.Bold", label: "In đậm", type: "bool", hint: "Đoạn {n} chưa in đậm hết." },
  { group: "Đoạn văn", path: "Paragraphs({n}).Alignment", label: "Căn lề", type: "choice", choices: [{ value: 1, label: "giữa" }], hint: "" },
  { group: "Ô", path: 'Worksheets({n}).Range("{range}").Value2', label: "Giá trị", type: "number", hint: "" },
];

describe("office exam rules", () => {
  it("says a rule in the teacher's words", () => {
    expect(sayCheck({ path: "Paragraphs(2).Range.Font.Bold", value: true, hint: "" }, catalog)).toBe("Đoạn 2: In đậm");
    expect(sayCheck({ path: "Paragraphs(2).Alignment", op: "ne", value: 1, hint: "" }, catalog)).toBe("Đoạn 2: Căn lề khác giữa");
    expect(sayCheck({ path: 'Worksheets(1).Range("B2:B6").Value2', value: 12.5, hint: "" }, catalog)).toBe("Trang tính 1, ô B2:B6: Giá trị bằng 12,5");
    expect(sayCheck({ path: "Unknown(1).Thing", op: "contains", value: "x", hint: "Chưa đúng yêu cầu." }, catalog)).toBe("Chưa đúng yêu cầu.");
    expect(sayCheck({ path: "", value: null, hint: "", noKeys: true, steps: [{ id: "Copy", name: "Copy" }, { id: "Paste", name: "Paste" }] }, catalog)).toBe(
      "Bấm Copy → Paste trên ribbon, không dùng phím tắt",
    );
  });

  it("fills and reads back the placeholders of a path", () => {
    expect(slotsOf('Worksheets({n}).Range("{range}")')).toEqual(["n", "range"]);
    expect(fillSlots("Paragraphs({n}).X", { n: "3" })).toBe("Paragraphs(3).X");
    expect(fillSlots("Paragraphs({n}).X", { n: " " })).toBe("Paragraphs({n}).X");
    expect(matchProperty('Worksheets(2).Range("B7").Value2', catalog)?.values).toEqual({ n: "2", range: "B7" });
  });

  it("names a paragraph by its first words", () => {
    const path = "Paragraphs({n}).Range.Font.Bold";
    expect(fillPath(path, { n: 'The "Garden' })).toBe('Paragraphs("The Garden").Range.Font.Bold');
    expect(fillPath(path, { n: "4" })).toBe("Paragraphs(4).Range.Font.Bold");
    expect(sayCheck({ path: 'Paragraphs("The Garden").Range.Font.Bold', value: false, hint: "" }, catalog)).toBe("Đoạn “The Garden”: In đậm: không");
    expect(slotFilled(path, "n", "The")).toBe(true);
    expect(slotFilled("Shapes({n}).Name", "n", "The")).toBe(false);
  });

  it("takes lengths in centimetres and hides unit notes", () => {
    expect([parseLength("3 cm"), parseLength("1 inch"), parseLength("12"), parseLength("2,5cm"), parseLength("ba")]).toEqual([85.04, 72, 12, 70.87, null]);
    const margin: GradableProperty = { group: "Trang", path: "PageSetup.LeftMargin", label: "Lề trái (pt, 1 inch = 72)", type: "number", hint: "" };
    expect(sayCheck({ path: margin.path, value: 85.05, hint: "" }, [margin])).toBe("Trang: Lề trái bằng 3 cm (85,05 pt)");
    expect(plainLabel("Màu trang (Page Color; màu Office: đỏ + 256 × xanh lá)")).toBe("Màu trang (Page Color)");
    expect(plainLabel("Màu chữ (màu Office: đỏ + 256 × xanh lá)")).toBe("Màu chữ");
  });

  it("reads typed values in the property's type", () => {
    expect(parseValue("1,5", "number")).toBe(1.5);
    expect(parseValue("abc", "number")).toBeNull();
    expect(parseValue("", "text")).toBeNull();
    expect(parseValue("0", "text")).toBe("0");
    expect(parseValue("false", "bool")).toBe(false);
  });

  it("hides suggestions a task already uses", () => {
    const suggestion = (path: string) => ({ path, value: true, before: "", hint: "" });
    const tasks = [{ id: "t", skill: "", text: "", help: "", checks: [{ path: "A", value: true, hint: "" }] }];
    expect(openSuggestions([suggestion("A"), suggestion("B")], tasks).map((item) => item.path)).toEqual(["B"]);
  });

  it("puts the suggestions that fit the task first", () => {
    const suggestion = (path: string, value: string | boolean) => ({ path, value, before: "", hint: path });
    const task = { id: "t", skill: "", text: "Chèn chữ “**Good luck!**” vào hình", help: "", checks: [] };
    const all = [suggestion("Paragraphs(1).Range.Font.Bold", true), suggestion("Shapes(3).Text", "Good luck!")];
    expect(rankSuggestions(all, task, catalog).map((item) => item.value)).toEqual(["Good luck!", true]);
  });

  it("reads an exam sheet copied from a PDF: wrapped lines, page numbers and answer dots", () => {
    const pasted = `MOS-WORD-OTTH
***Project 01 - Vườn trường:
 Task 1: Thêm “Cây xanh” vào Category.
Task 2: Tô đậm tiêu đề của trang bìa rồi
căn giữa. ..............
 Page | 1
 MOS-WORD-OTTH
***Project 15:
 Task 1: Đặt lề 1.5 cm.`;
    expect(parseExamText(pasted)).toEqual([
      { number: 1, title: "Vườn trường", tasks: ["Thêm “Cây xanh” vào Category.", "Tô đậm tiêu đề của trang bìa rồi căn giữa."] },
      { number: 15, title: "Project 15", tasks: ["Đặt lề 1.5 cm."] },
    ]);
    expect(parseExamText("Project 1\nTask 1: Đặt thành 3 giây.\n 5\n\f MOS-POWERPOINT-OTTH\nTask 2: Đặt cỡ chữ thành\n12")[0].tasks).toEqual(["Đặt thành 3 giây.", "Đặt cỡ chữ thành 12"]);
    expect(parseExamText("chỉ là chữ")).toEqual([]);
  });

  it("matches starter files to projects by number", () => {
    expect(projectNumberOf("Project 05.docx")).toBe(5);
    expect(projectNumberOf("Project 12_Vuon.pptx")).toBe(12);
    expect(projectNumberOf("Baitap.docx")).toBeNull();
  });

  it("puts quoted words in bold once", () => {
    expect(boldQuoted("Nhập “XIN CHÀO”.")).toBe("Nhập “**XIN CHÀO**”.");
    expect(boldQuoted("Nhập “**CHÀO**”.")).toBe("Nhập “**CHÀO**”.");
  });
});

describe("files and buttons", () => {
  const file = (name: string, size = 10) => ({ name, size });

  it("accepts only the app's own file as a starter, and known types as extras", () => {
    expect(fileProblem(file("Project 01.DOCX"), "starter", "word")).toBeNull();
    expect(fileProblem(file("Project 08.doc"), "starter", "word")).toContain(".docx");
    expect(fileProblem(file("Robot.glb"), "extra", "word")).toBeNull();
    expect(fileProblem(file("setup.exe"), "extra", "word")).toContain("setup.exe");
    expect(fileProblem(file("Trong.docx", 0), "starter", "word")).toContain("rỗng");
    expect(fileProblem(file("To.mp4", 21 * 1024 * 1024), "extra", "word")).toContain("20 MB");
  });

  it("finds buttons by name or place, best names first", () => {
    const commands = [
      { id: "FormatPainter", name: "Format Painter", where: "Home › Clipboard" },
      { id: "PasteSpecialDialog", name: "Paste Special", where: "Home › Clipboard" },
      { id: "Paste", name: "Paste", where: "Home › Clipboard" },
      { id: "Bold", name: "Bold", where: "Home › Font" },
    ];
    expect(searchCommands(commands, "paste").map((item) => item.id)).toEqual(["PasteSpecialDialog", "Paste"]);
    expect(searchCommands(commands, "clipboard")).toHaveLength(3);
  });
});

describe("importing files and finding gaps", () => {
  it("pairs files with projects by number and reports the rest", () => {
    const files = ["Project 05_Lop hoc.docx", "Dap an Project 5.docx", "Project 08.doc", "Project 9.docx", "Ghi chu.docx"].map((name) => ({ name, size: 5 }));
    const { byNumber, unused } = matchFiles(files, [5, 8], "word");
    expect([...byNumber].map(([number, file]) => [number, file.name])).toEqual([[5, "Project 05_Lop hoc.docx"]]);
    expect(unused).toHaveLength(4);
  });

  it("lists what is missing with the place to fill it in", () => {
    const task = { checks: [], help: "", id: "t1", skill: "", text: "Làm gì đó" };
    const gaps = gapsOf([{ answer: null, extras: [], id: "p1", starter: { id: "f", name: "a.docx", size: 1 }, suggestions: [], tasks: [task], title: "Một" }]);
    expect(gaps).toEqual([
      { projectId: "p1", spot: "answer", text: "Project 1: Chưa có file đáp án" },
      { projectId: "p1", spot: "checks", taskId: "t1", text: "Project 1 · Nhiệm vụ 1: Chưa có điều kiện chấm" },
    ]);
  });

  it("turns colours into Office numbers and back", () => {
    expect(colorToOffice("#ff0000")).toBe(255);
    expect(colorFromOffice(colorToOffice("#1f4e79"))).toBe("#1f4e79");
  });
});
