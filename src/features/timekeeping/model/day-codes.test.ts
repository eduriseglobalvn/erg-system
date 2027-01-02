import { expect, test } from "vitest";

import { newIdempotencyKey } from "../api/timekeeping-api";
import { codeMeta, DAY_CODE, dayCodeFor, sheetCode, timingExcuse } from "./day-codes";

test("timesheet symbols follow the plan", () => {
  expect(DAY_CODE.HALF.code).toBe("½");
  expect(Object.fromEntries(Object.entries(DAY_CODE).map(([status, { code }]) => [status, code]))).toEqual({
    FULL: "X", LATE_EARLY: "M", HALF: "½", LEAVE: "P", SICK: "Ô", BUSINESS: "CT",
    MISSING_PUNCH: "KC", ABSENT_UNPAID: "KC", HOLIDAY: "L", UNPAID_OFF: "KL", OFF: "",
  });
});

test("unpaid leave shows KP", () => {
  expect(dayCodeFor("LEAVE", "UNPAID").code).toBe("KP");
  expect(dayCodeFor("LEAVE", "ANNUAL").code).toBe("P");
  expect(dayCodeFor("FULL", "UNPAID").code).toBe("X");
});

test("a late day whose explanation is approved is no longer a warning", () => {
  expect(dayCodeFor("LATE_EARLY", null, "LATE")).toEqual({ code: "MĐ", label: "Muộn, đã duyệt", tone: "success" });
  expect(dayCodeFor("LATE_EARLY", null, null).tone).toBe("warning");
  expect(codeMeta("M", "BOTH")?.label).toBe("Muộn, về sớm, đã duyệt");
  expect(sheetCode({ code: "M", excuse: "EARLY" })).toBe("MĐ");
  expect(sheetCode({ code: "M" })).toBe("M");
});

test("a side still unexplained keeps the day late", () => {
  expect(timingExcuse({ lateMinutes: 61, lateApproved: true })).toBe("LATE");
  expect(timingExcuse({ earlyMinutes: 20, lateApproved: true, lateMinutes: 61 })).toBeNull();
  expect(timingExcuse({ earlyApproved: true, earlyMinutes: 20, lateApproved: true, lateMinutes: 61 })).toBe("BOTH");
  expect(timingExcuse({ earlyMinutes: 0, lateMinutes: 0 })).toBeNull();
});

test("newIdempotencyKey is 36 chars even without crypto.randomUUID", () => {
  expect(newIdempotencyKey()).toHaveLength(36);
  const original = crypto.randomUUID;
  Object.defineProperty(crypto, "randomUUID", { configurable: true, value: undefined });
  try {
    const key = newIdempotencyKey();
    expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(newIdempotencyKey()).not.toBe(key);
  } finally {
    Object.defineProperty(crypto, "randomUUID", { configurable: true, value: original });
  }
});
