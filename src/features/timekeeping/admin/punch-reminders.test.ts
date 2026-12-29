import { describe, expect, it } from "vitest";

import type { PunchReminder } from "../api/timekeeping-types";
import { agoLabel, periodNoteLabel, reminderSummary } from "./punch-reminders";

const NOW = new Date("2026-12-29T08:30:00+07:00");
const before = (seconds: number) => new Date(NOW.getTime() - seconds * 1000).toISOString();

describe("agoLabel", () => {
  it.each([
    [30, "vừa xong"],
    [12 * 60, "12 phút trước"],
    [65 * 60, "1 giờ 5 phút trước"],
    [120 * 60, "2 giờ trước"],
    [-90, "vừa xong"], // the admin's clock is behind the server's: never a negative time
  ])("%i seconds ago is %s", (seconds, label) => {
    expect(agoLabel(before(seconds), NOW)).toBe(label);
  });
});

describe("reminderSummary", () => {
  const reminder = (userId: string, minutes: number): PunchReminder => ({ userId, at: before(minutes * 60) });

  it("counts this person's reminders and dates the latest", () => {
    expect(reminderSummary([reminder("a", 5), reminder("b", 1)], "a", NOW)).toBe("Đã nhắc 1 lần · 5 phút trước");
    expect(reminderSummary([reminder("a", 32), reminder("a", 12)], "a", NOW)).toBe("Đã nhắc 2 lần · gần nhất 12 phút trước");
  });

  it("says nothing for a person not reminded, or an older backend", () => {
    expect(reminderSummary([reminder("b", 1)], "a", NOW)).toBeNull();
    expect(reminderSummary(undefined, "a", NOW)).toBeNull();
  });
});

describe("periodNoteLabel", () => {
  it("words each note and stays silent without one", () => {
    expect(periodNoteLabel("SOON")).toBe("Có tiết trong 30 phút tới");
    expect(periodNoteLabel("TODAY")).toBe("Hôm nay có tiết");
    expect(periodNoteLabel("NONE")).toBe("Hôm nay không có tiết");
    expect(periodNoteLabel(null)).toBeNull();
    expect(periodNoteLabel(undefined)).toBeNull();
  });
});
