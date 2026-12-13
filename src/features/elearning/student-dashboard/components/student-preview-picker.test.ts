import { expect, it } from "vitest";

import { groupPreviewClasses } from "./student-preview-picker";

it("groups classes by school and sorts both by Vietnamese name with numbers", () => {
  const schools = groupPreviewClasses([
    { id: "a", className: "10A", schoolId: "s2", schoolName: "THCS Bình An" },
    { id: "b", className: "6B", schoolId: "s1", schoolName: "TH An Phú" },
    { id: "c", className: "6A", schoolId: "s1", schoolName: "TH An Phú" },
    { id: "d", className: "9A", schoolId: "s2", schoolName: "THCS Bình An" },
  ]);
  expect(schools.map((school) => school.name)).toEqual(["TH An Phú", "THCS Bình An"]);
  expect(schools[0].classes.map((item) => item.className)).toEqual(["6A", "6B"]);
  expect(schools[1].classes.map((item) => item.className)).toEqual(["9A", "10A"]);
});
