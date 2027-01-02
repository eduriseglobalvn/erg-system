import { describe, expect, it } from "vitest";

import { dayMark, pendingDates } from "./month-day";

const IN = "2026-10-14T00:53:00Z";
const OUT = "2026-10-14T10:04:00Z";

describe("dayMark", () => {
  it("gives the times with the status", () => {
    expect(dayMark({ status: "FULL", inTime: IN, outTime: OUT })).toMatchObject({ times: "07:53–17:04", tone: "success" });
    expect(dayMark({ status: "OFF" })).toBeNull();
  });

  it("marks the punch that is missing, and only while it still counts as missing", () => {
    expect(dayMark({ status: "MISSING_PUNCH", inTime: IN })).toMatchObject({ label: "Thiếu giờ ra", times: "07:53–?" });
    expect(dayMark({ status: "MISSING_PUNCH", outTime: OUT })).toMatchObject({ label: "Thiếu giờ vào", times: "?–17:04" });
    expect(dayMark({ status: "FULL", inTime: IN })).toMatchObject({ times: "07:53" });
  });

  it("shows an approved late day as fine, and today as still running", () => {
    expect(dayMark({ status: "LATE_EARLY", excuse: "LATE", inTime: IN })).toMatchObject({ label: "Muộn, đã duyệt", tone: "success" });
    expect(dayMark({ status: "LATE_EARLY", running: true, inTime: IN })).toMatchObject({ label: "Đang làm", times: "07:53–…" });
  });
});

describe("pendingDates", () => {
  it("covers single days and ranges of pending requests only", () => {
    const dates = ["2026-10-12", "2026-10-13", "2026-10-14", "2026-10-15"];
    const requests = [
      { status: "PENDING", fromDate: "2026-10-12", toDate: "2026-10-13" },
      { status: "PENDING", workDate: "2026-10-15" },
      { status: "APPROVED", workDate: "2026-10-14" },
    ] as const;
    expect([...pendingDates(requests, dates)]).toEqual(["2026-10-12", "2026-10-13", "2026-10-15"]);
  });
});
