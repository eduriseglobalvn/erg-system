import { describe, expect, it } from "vitest";

import { LIVE_IDLE_AFTER_MS, livePresence, mergeLiveFrame } from "@/features/lms/components/assignment-progress-live";

const NOW = Date.parse("2026-12-02T08:00:00Z");
const ago = (ms: number) => new Date(NOW - ms).toISOString();

describe("mergeLiveFrame", () => {
  it("replaces running rows with a snapshot but keeps rows that already ended", () => {
    const current = {
      s1: { studentId: "s1", status: "in_progress", answered: 1 },
      s2: { studentId: "s2", status: "submitted" },
    };
    const next = mergeLiveFrame(current, { type: "snapshot", data: { rows: [{ studentId: "s3", status: "in_progress" }] } });
    expect(Object.keys(next).sort()).toEqual(["s2", "s3"]);
  });

  it("merges a presence row into the counts already known", () => {
    const current = { s1: { studentId: "s1", status: "in_progress", answered: 2, total: 10 } };
    const next = mergeLiveFrame(current, { type: "row", data: { studentId: "s1", connected: true, index: 4 } });
    expect(next.s1).toEqual({ studentId: "s1", status: "in_progress", answered: 2, total: 10, connected: true, index: 4 });
    expect(mergeLiveFrame(current, { type: "row", data: {} })).toBe(current);
    // A presence row carries no marks: the ones from the last save stay.
    const marked = mergeLiveFrame(current, { type: "row", data: { studentId: "s1", marks: "cw-" } });
    expect(mergeLiveFrame(marked, { type: "row", data: { studentId: "s1", connected: false } }).s1.marks).toBe("cw-");
    expect(mergeLiveFrame(current, { type: "error", data: { code: "FORBIDDEN" } })).toBe(current);
  });
});

describe("livePresence", () => {
  it("is null once the attempt ended", () => {
    expect(livePresence({ studentId: "s", status: "graded", connected: true }, NOW)).toBeNull();
  });

  it("tells working, away (tab hidden), idle and closed apart", () => {
    expect(livePresence({ studentId: "s", status: "in_progress", connected: true, lastActivityAt: ago(10_000) }, NOW)).toBe("active");
    expect(livePresence({ studentId: "s", connected: true, hidden: true, lastActivityAt: ago(10_000) }, NOW)).toBe("away");
    expect(livePresence({ studentId: "s", connected: true, hidden: true, lastActivityAt: ago(LIVE_IDLE_AFTER_MS + 1) }, NOW)).toBe("away");
    expect(livePresence({ studentId: "s", connected: true, lastActivityAt: ago(LIVE_IDLE_AFTER_MS + 1) }, NOW)).toBe("idle");
    expect(livePresence({ studentId: "s", connected: false, lastActivityAt: ago(LIVE_IDLE_AFTER_MS + 1) }, NOW)).toBe("left");
    // A save just now but no socket on this node: still working.
    expect(livePresence({ studentId: "s", connected: false, lastActivityAt: ago(5_000) }, NOW)).toBe("active");
  });
});
