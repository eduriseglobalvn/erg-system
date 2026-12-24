import { describe, expect, it } from "vitest";
import { createCliff } from "@/features/games/swing/engine/swing-map";
import { SwingRun } from "@/features/games/swing/engine/swing-run";
import { firstSwing, progressToSend, seedFromRoom, toProgress } from "./room-seed";

describe("seedFromRoom", () => {
  it("is stable, differs between rooms and stays a positive int below 2^31", () => {
    const a = seedFromRoom("abc");
    expect(seedFromRoom("abc")).toBe(a);
    expect(seedFromRoom("abd")).not.toBe(a);
    expect(Number.isInteger(a)).toBe(true);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(2 ** 31);
  });
});

describe("toProgress", () => {
  it("reports height as value and hearts as lives", () => {
    expect(toProgress({ meters: 12.6, hearts: 2, phase: "climb" })).toEqual({
      value: 12.6,
      stage: 0,
      lives: 2,
      activity: "climb",
    });
  });

  it("calls an open question asked, so the teacher sees who is answering", () => {
    expect(toProgress({ meters: 5, hearts: 3, phase: "question" }).activity).toBe("asked");
  });
});

describe("progressToSend", () => {
  const report = { meters: 0, hearts: 3, phase: "question", sent: "" };

  it("sends nothing before the cliff is on screen, so a reload never reports 0 m and full hearts", () => {
    expect(progressToSend(report, false)).toBeNull();
  });

  it("sends what changed once the cliff is ready, and nothing when it is the same", () => {
    const first = progressToSend(report, true);
    expect(first?.data).toEqual(toProgress(report));
    expect(progressToSend({ ...report, sent: first!.key }, true)).toBeNull();
  });
});

describe("firstSwing", () => {
  it("resumes from the player's last reported height and hearts", () => {
    expect(firstSwing({ value: 30, lives: 1 })).toEqual({ meters: 30, hearts: 1 });
  });

  it("starts fresh when nothing was reported yet", () => {
    expect(firstSwing({ value: 0, lives: 0 })).toBeUndefined();
    expect(firstSwing(null)).toBeUndefined();
  });

  it("brings back a fall question that was open, at the height it was asked", () => {
    const open = { no: 2, kind: "FALL", total: 3, marks: [], open: true };
    expect(firstSwing({ value: 30, lives: 2 }, open)).toEqual({ meters: 30, hearts: 2, round: "FALL" });
  });

  it("brings back an open hearts question with no hearts left", () => {
    const open = { no: 2, kind: "HEARTS", total: 3, marks: [], open: true };
    expect(firstSwing({ value: 30, lives: 0 }, open)).toEqual({ meters: 30, hearts: 0, round: "HEARTS" });
  });

  it("leaving during the opening questions does not skip them", () => {
    const open = { no: 1, kind: "START", total: 3, marks: [true], open: true };
    // The first hold hangs above the sea, so a height is reported while the questions are still open.
    const value = Math.floor(new SwingRun(createCliff(1)).meters);
    expect(value).toBeGreaterThan(0);
    const back = new SwingRun(createCliff(1), firstSwing({ value, lives: 3 }, open));
    expect(back.phase).toBe("question");
    expect(back.round).toBe("START");
  });

  it("ignores a round that is already closed", () => {
    const closed = { no: 2, kind: "FALL", total: 3, marks: [], open: false };
    expect(firstSwing({ value: 30, lives: 2 }, closed)).toEqual({ meters: 30, hearts: 2 });
  });

  it("keeps the default hearts when lives were not reported", () => {
    expect(firstSwing({ value: 8, lives: 0 })?.hearts).toBeGreaterThan(0);
  });
});
