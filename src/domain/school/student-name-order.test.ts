import { describe, expect, it } from "vitest";

import { compareStudentNames, sortByStudentName, splitStudentName } from "./student-name-order";

describe("student name order", () => {
  it("splits the given name off the end", () => {
    expect(splitStudentName("  Nguyễn  Văn An ")).toEqual({ family: "Nguyễn Văn", given: "An" });
    expect(splitStudentName("An")).toEqual({ family: "", given: "An" });
  });

  it("orders by given name, then by family + middle name", () => {
    const names = ["Lê Văn Bình", "Trần Thị Bình", "Nguyễn Văn An", "Đỗ Quỳnh Anh", "Bùi Xuân Anh", "Đào Hoàng Nam"];
    expect(sortByStudentName(names, (name) => name)).toEqual([
      "Nguyễn Văn An",
      "Bùi Xuân Anh",
      "Đỗ Quỳnh Anh",
      "Lê Văn Bình",
      "Trần Thị Bình",
      "Đào Hoàng Nam",
    ]);
  });

  it("uses Vietnamese letters (Đ after D) and tolerates missing names", () => {
    expect(compareStudentNames("Lê Văn Dũng", "Lê Văn Đạt")).toBeLessThan(0);
    expect(compareStudentNames(null, "Lê An")).toBeLessThan(0);
  });
});
