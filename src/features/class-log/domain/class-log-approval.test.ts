import { describe, expect, it } from "vitest";

import { approvalWeekLabel, approvedText } from "./class-log-approval";

describe("class log approval", () => {
  it("names who confirmed whose log, where, for which week and when", () => {
    const event = { id: "1", action: "APPROVED" as const, actorName: "Trưởng phòng A", note: null, at: new Date(2026, 11, 25, 16, 55).toISOString() };
    expect(approvedText(event, { teacherName: "B", schoolName: "C", week: approvalWeekLabel("2026-12-21") }))
      .toBe("Trưởng phòng A đã xác nhận sổ đầu bài của giáo viên B tại trường C, tuần 21–25/12, lúc 16:55 25/12/2026");
  });

  it("runs to a weekend lesson and spells both months across a month end", () => {
    expect(approvalWeekLabel("2026-12-21", "2026-12-26")).toBe("21–26/12");
    expect(approvalWeekLabel("2026-12-28", "2026-12-29")).toBe("28/12–01/01");
  });
});
