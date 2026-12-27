import { describe, expect, it } from "vitest";

import { ApiClientError } from "@/lib/api-client/errors";

import { attendanceErrorMessage, attendanceSavedMessage, countLabel, markLabels } from "./attendance-copy";

describe("countLabel", () => {
  it("lowercases only the first letter", () => {
    expect(countLabel(markLabels.present)).toBe("có mặt");
    expect(countLabel(markLabels.absentUnexcused)).toBe("vắng K");
    expect(countLabel(markLabels.absentExcused)).toBe("vắng P");
  });
});

describe("attendanceErrorMessage", () => {
  it("explains a period that has not happened yet", () => {
    const error = new ApiClientError("x", "GRAPHQL_ERROR", 200, [{ extensions: { code: "PERIOD_NOT_HAPPENED" } }]);
    expect(attendanceErrorMessage(error)).toBe("Tiết này chưa bắt đầu nên chưa điểm danh, chưa ghi sổ được.");
    expect(attendanceErrorMessage(new Error("boom"))).toBe("Chưa lưu được điểm danh. Thử lại sau.");
  });
});

describe("attendanceSavedMessage", () => {
  const saved = { className: "6/1", periodNo: 1 };

  it("names every period the save covered", () => {
    expect(attendanceSavedMessage({ ...saved, attendancePeriods: [1, 2] })).toBe("Đã lưu điểm danh tiết 1 và 2 lớp 6/1, ghi sổ đầu bài tiết 1.");
    expect(attendanceSavedMessage({ ...saved, attendancePeriods: [1, 2, 3] })).toBe("Đã lưu điểm danh tiết 1, 2 và 3 lớp 6/1, ghi sổ đầu bài tiết 1.");
  });

  it("keeps the short message for one period", () => {
    expect(attendanceSavedMessage({ ...saved, attendancePeriods: [1] })).toBe("Đã lưu điểm danh và ghi sổ đầu bài.");
    expect(attendanceSavedMessage(saved)).toBe("Đã lưu điểm danh và ghi sổ đầu bài.");
  });
});
