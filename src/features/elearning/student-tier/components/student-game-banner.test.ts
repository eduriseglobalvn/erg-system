import { expect, test } from "vitest";

import { gameNotices } from "./student-game-banner";

const event = (id: string, startsAt: string, endsAt: string, multiplier = 2) => ({ id, title: `Sự kiện ${id}`, note: "", startsAt, endsAt, multiplier });
const now = Date.parse("2026-12-25T12:00:00+07:00");

test("a running event, a coming one and the next reset each give a banner; an ended event gives none", () => {
  const notices = gameNotices({
    paused: false,
    nextReset: { startsOn: "2027-01-05", name: "Mùa xuân", announcement: "" },
    events: [event("a", "2026-12-24T00:00:00+07:00", "2026-12-26T00:00:00+07:00"), event("b", "2026-12-27T00:00:00+07:00", "2026-12-28T00:00:00+07:00", 1), event("c", "2026-12-01T00:00:00+07:00", "2026-12-02T00:00:00+07:00")],
  }, now);
  expect(notices.map((n) => [n.id, n.severity, n.title])).toEqual([
    ["event:a:on", "success", "Đang diễn ra: Sự kiện a"],
    ["event:b:soon", "info", "Sắp diễn ra: Sự kiện b"],
    ["reset:2027-01-05", "info", "Reset rank ngày 05/01/2027"],
  ]);
  expect(notices[0].text.startsWith("XP ×2 · ")).toBe(true);
  expect(notices[1].text.startsWith("XP")).toBe(false);
  expect(notices[2].text).toBe("Mùa xuân");
});

test("a rank pause comes first", () => {
  expect(gameNotices({ paused: true, nextReset: null, events: [] }, now).map((n) => n.id)).toEqual(["paused"]);
});
