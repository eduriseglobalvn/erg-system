import { expect, it } from "vitest";

import { mapDirectorySchool, mapSchoolStudent, studentDisplayStatus, toApiStatus } from "./mappers";

it("shows enrolled and active students as studying, whatever the letter case", () => {
  expect(["ACTIVE", "active", "ENROLLED"].map(studentDisplayStatus)).toEqual(["studying", "studying", "studying"]);
  expect(studentDisplayStatus("AT_RISK")).toBe("at-risk");
  expect(studentDisplayStatus("INACTIVE")).toBe("inactive");
  expect(studentDisplayStatus("ARCHIVED")).toBe("left");
  expect(studentDisplayStatus("PENDING_APPROVAL")).toBe("pending");
});

it("keeps archived schools apart from paused ones", () => {
  const status = (value: string) => mapDirectorySchool({ schoolType: "SECONDARY", status: value } as Parameters<typeof mapDirectorySchool>[0]).status;
  expect(["ARCHIVED", "PAUSED", "SUSPENDED"].map(status)).toEqual(["archived", "paused", "paused"]);
  expect(toApiStatus("archived")).toBe("ARCHIVED");
});

it("carries a teacher's report that a student left, and nothing when there is none", () => {
  const row = { id: "s1", fullName: "Phan Thị An", subjectIds: [], status: "ACTIVE" };
  expect(mapSchoolStudent(row).withdrawal).toBeNull();
  expect(mapSchoolStudent({ ...row, withdrawalRequestedAt: "2026-12-28T10:00:00Z", withdrawalReason: "Chuyển trường", withdrawalRequestedByName: "Cô Lan" }).withdrawal)
    .toEqual({ requestedAt: "2026-12-28T10:00:00Z", reason: "Chuyển trường", requestedBy: "Cô Lan" });
});
