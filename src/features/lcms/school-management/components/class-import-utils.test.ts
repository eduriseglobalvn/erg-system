import { describe, expect, it } from "vitest";
import { buildClassImportPreview, parseClassImportCsv } from "@/features/lcms/school-management/components/class-import-utils";

describe("class import preview", () => {
  it("maps a complete spreadsheet and validates grades against the school", () => {
    const rows = buildClassImportPreview([
      ["Tên lớp", "Khối", "Giáo viên phụ trách", "Sĩ số"],
      ["10A1", "10", "Nguyễn Văn A", 42],
      ["11A2", "11", "Trần Thị B", 40],
    ], { existingClassNames: [], grades: ["10", "11", "12"], usesGrades: true });

    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.valid)).toBe(true);
    expect(rows[0]).toMatchObject({ grade: "10", name: "10A1", studentCount: 42 });
  });

  it("blocks wrong grades and duplicate classes before confirmation", () => {
    const rows = buildClassImportPreview([
      ["Tên lớp", "Khối", "Giáo viên", "Sĩ số"],
      ["10A1", "9", "Nguyễn Văn A", 42],
      ["12A1", "12", "Trần Thị B", 40],
      ["12A1", "12", "Lê Văn C", 38],
    ], { existingClassNames: ["10A1"], grades: ["10", "11", "12"], usesGrades: true });

    expect(rows[0].issues).toContain("Lớp đã tồn tại trong trường");
    expect(rows[0].issues).toContain("Khối 9 không thuộc loại trường này");
    expect(rows[2].issues).toContain("Trùng tên lớp trong file");
  });

  it("parses quoted Google Sheets CSV values", () => {
    expect(parseClassImportCsv('"Tên lớp","Giáo viên"\n"A, nâng cao","Nguyễn Văn A"')).toEqual([
      ["Tên lớp", "Giáo viên"],
      ["A, nâng cao", "Nguyễn Văn A"],
    ]);
  });

  it("automatically detects a Vietnamese school roster and extracts classes without error", () => {
    const rosterMatrix = [
      ["", "Trường THCS TRƯƠNG CÔNG ĐỊNH"],
      ["", "Gv phụ trách: Trần Tường Tuấn"],
      ["STT", "HỌ VÀ TÊN", "", "LỚP"],
      ["1", "Lê Hoàng Ngọc", "Anh", "9A1"],
      ["2", "Nguyễn Minh Trầm", "Anh", "9A1"],
      ["3", "Lê Hà Hồng", "Ánh", "9A1"],
    ];

    const rows = buildClassImportPreview(rosterMatrix, {
      existingClassNames: [],
      grades: ["6", "7", "8", "9"],
      usesGrades: true,
    });

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      name: "9A1",
      grade: "9",
      studentCount: 3,
      valid: true,
      issues: [],
    });
  });

  it("reads a class column named with the school year and never turns students into classes", () => {
    const options = { existingClassNames: [], grades: ["6", "7", "8", "9"], usesGrades: true };
    const roster = [
      ["DANH SÁCH LỚP 2026 - 2027", "", "", ""],
      ["STT", "Họ và tên", "Ngày sinh", "Lớp 2627"],
      [1, "Nguyễn Khánh An", "19/12/2015", "6A1"],
      [2, "Huỳnh Hồ Minh An", "19/03/2015", "6A1"],
      [3, "Phan Ngọc Mỹ Anh", "13/03/2015", "7A2"],
    ];
    expect(buildClassImportPreview(roster, options).map((row) => [row.name, row.grade, row.studentCount, row.valid]))
      .toEqual([["6A1", "6", 2, true], ["7A2", "7", 1, true]]);

    const withoutClass = roster.map((row) => row.slice(0, 3));
    expect(buildClassImportPreview(withoutClass, options)).toEqual([]);
  });
});
