import { describe, expect, it } from "vitest";

import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { journeyAt, journeyCaption, noelJourney } from "./noel-journey";

const list = (prefix: string, n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i + 1}`, submittedAt: `2026-12-${String(i + 1).padStart(2, "0")}` }) as StudentDashboardAssignment);

describe("noelJourney", () => {
  it("puts the train on the last handed-in stop when there are eight", () => {
    const j = noelJourney(list("d", 5), list("o", 3));
    expect(j.trainSlot).toBe(5);
    expect(j.stops.map((s) => s.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(j.stops.filter((s) => s.done)).toHaveLength(5);
  });

  it("ends a short list at Ga Noel", () => {
    const j = noelJourney(list("d", 1), list("o", 2));
    expect(j.stops.map((s) => s.slot)).toEqual([6, 7, 8]);
    expect(j.trainSlot).toBe(6);
  });

  it("shows the eight stops around the train in a long list", () => {
    const j = noelJourney(list("d", 20), list("o", 10));
    expect(j.stops[0].number).toBe(16);
    expect(j.trainSlot).toBe(5);
    expect(j.stops[4].done).toBe(true);
    expect(j.stops[5].done).toBe(false);
  });

  it("keeps the train on the picture at both ends", () => {
    expect(noelJourney([], list("o", 12)).trainSlot).toBe(0);
    expect(noelJourney(list("d", 12), []).trainSlot).toBe(8);
    expect(noelJourney([], [])).toMatchObject({ stops: [], total: 0, trainSlot: 8 });
  });

  it("makes overdue work the next stop", () => {
    const open = [{ id: "later" }, { id: "late", status: "overdue" }] as StudentDashboardAssignment[];
    expect(noelJourney([], open).stops.map((s) => s.assignment.id)).toEqual(["late", "later"]);
  });

  it("orders handed-in work by hand-in time", () => {
    expect(noelJourney(list("d", 3).reverse(), []).stops.map((s) => s.assignment.id)).toEqual(["d1", "d2", "d3"]);
  });
});

it("writes the caption for each state", () => {
  const item = (id: string, extra: object = {}) => ({ id, title: `Bài ${id}`, ...extra }) as StudentDashboardAssignment;
  const at = (done: StudentDashboardAssignment[], open: StudentDashboardAssignment[]) => journeyCaption(noelJourney(done, open), "ready");
  expect(at([item("a")], [item("b", { dueLabel: "Quá hạn 1 ngày" })])).toEqual({ title: "Đã nộp 1/2 bài.", detail: "Ga tiếp: Bài b (quá hạn 1 ngày)" });
  expect(at([item("a")], []).title).toContain("đã tới Ga Noel");
  expect(at([], []).title).toContain("Chưa có bài");
  expect(journeyCaption(noelJourney([], []), "loading").title).toContain("đang trên đường tới");
  expect(journeyCaption(noelJourney([], []), "failed").title).toContain("Chưa tải được");
});

it("rewinds to an earlier count for the roll forward", () => {
  const before = journeyAt(noelJourney(list("d", 5), list("o", 3)), 3);
  expect(before.trainSlot).toBe(3);
  expect(before.stops.filter((stop) => stop.done)).toHaveLength(3);
});

it("never claims the last stop while older assignments are still on the server", () => {
  const j = noelJourney(list("d", 50), [], true);
  expect(j.trainSlot).toBe(7);
  expect(j.stops.map((s) => s.slot)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(journeyCaption(j, "ready")).toEqual({ title: "Đã nộp 50/50 bài gần nhất.", detail: "Các bài cũ hơn nằm trong mục Bài tập." });
});
