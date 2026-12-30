import { describe, expect, it } from "vitest";

import { ApiClientError } from "@/lib/api-client/errors";

import { attendanceErrorMessage, countLabel, markLabels, savedLabel } from "./attendance-copy";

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

describe("savedLabel", () => {
  it("names the periods only when the change reached more than one", () => {
    expect(savedLabel([4])).toBe("Đã lưu");
    expect(savedLabel([4, 5])).toBe("Đã lưu tiết 4 và 5");
    expect(savedLabel([1, 2, 3])).toBe("Đã lưu tiết 1, 2 và 3");
  });
});
