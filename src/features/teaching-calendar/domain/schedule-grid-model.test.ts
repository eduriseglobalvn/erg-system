import { expect, it } from "vitest";

import { classesOverWeeklyLimit, latestDraftId, otherLessonsByCell } from "./schedule-grid-model";

it("picks the newest DRAFT batch, ignoring other statuses", () => {
  const items = [
    { createdAt: "2026-11-10T08:00:00Z", id: "old", status: "DRAFT" },
    { createdAt: "2026-11-16T08:00:00Z", id: "new", status: "DRAFT" },
    { createdAt: "2026-11-17T08:00:00Z", id: "published", status: "PUBLISHED" },
  ];
  expect(latestDraftId(items)).toBe("new");
  expect(latestDraftId([])).toBeUndefined();
  expect(latestDraftId(undefined)).toBeUndefined();
});

it("warns only for classes with more than 2 periods in the week", () => {
  const row = (classId: string) => ({ classId, className: classId.toUpperCase() });
  expect(classesOverWeeklyLimit([row("a"), row("a"), row("b")])).toEqual([]);
  expect(classesOverWeeklyLimit([row("a"), row("a"), row("a"), row("b"), row("")])).toEqual([{ className: "A", count: 3 }]);
});

it("lists the school's lessons of other batches by cell, leaving out the batch being edited and other weeks", () => {
  const event = (id: string, batchId: string, date: string, periodStart: number, periodCount = 1) =>
    ({ batchId, className: id, date, id, periodCount, periodStart, teachers: [{ displayName: `GV ${id}`, role: "MAIN", userId: id }] }) as never;
  const cells = otherLessonsByCell([
    event("9A1", "applied", "2026-11-30", 1, 2),
    event("9A6", "applied", "2026-11-30", 1),
    event("mine", "editing", "2026-12-01", 3),
    event("later", "applied", "2026-12-07", 1),
  ], "editing", "2026-11-30");
  expect(Object.fromEntries(cells)).toEqual({ "1:1": ["9A1 · GV 9A1", "9A6 · GV 9A6"], "1:2": ["9A1 · GV 9A1"] });
});
