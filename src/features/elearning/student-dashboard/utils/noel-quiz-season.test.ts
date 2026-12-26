import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { isNoelQuizDecorated, noelQuizStation } from "./noel-quiz-season";

const student = { viewerKind: "student" as const };
const homework = { id: "a1", kind: "PRACTICE" as const };
const base = { phase: "countdown" as const, viewer: student, preview: false, assignment: homework };

describe("who gets the decorated player", () => {
  it("decorates a signed-in student on homework or self-practice, in season", () => {
    expect(isNoelQuizDecorated(base)).toBe(true);
    expect(isNoelQuizDecorated({ ...base, assignment: {} })).toBe(true);
    expect(isNoelQuizDecorated({ ...base, phase: "new-year" })).toBe(true);
    // A learner who signed in on the staff page is still a student.
    expect(isNoelQuizDecorated({ ...base, viewer: { viewerKind: "teacher", learnerPortal: "lms" } })).toBe(true);
  });

  it("leaves tests, unknown kinds, staff, guests and the rest of the year plain", () => {
    expect(isNoelQuizDecorated({ ...base, assignment: { id: "a1", kind: "TEST" } })).toBe(false);
    expect(isNoelQuizDecorated({ ...base, assignment: { id: "a1" } })).toBe(false);
    expect(isNoelQuizDecorated({ ...base, preview: true })).toBe(false);
    expect(isNoelQuizDecorated({ ...base, viewer: { viewerKind: "teacher" } })).toBe(false);
    expect(isNoelQuizDecorated({ ...base, viewer: null })).toBe(false);
    expect(isNoelQuizDecorated({ ...base, phase: null })).toBe(false);
  });

  // Games, portable packages, the desktop exam player and the editor stay plain because they never ask.
  it("is supplied to the player by the student quiz session alone", () => {
    const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)]));
    const askers = files("src").filter((file) => /\.tsx?$/.test(file) && !file.includes(".test.") && readFileSync(file, "utf8").includes("useNoelQuizSeason"));
    expect(askers.map((file) => file.split(/[\\/]/).pop()).sort()).toEqual(["student-dashboard-quiz-session.tsx", "use-noel-quiz-season.ts"]);
  });
});

const item = (id: string, status: StudentDashboardAssignment["status"], extra: Partial<StudentDashboardAssignment> = {}) =>
  ({ id, status, title: id, ...extra }) as StudentDashboardAssignment;

describe("station numbers", () => {
  const list = [item("a", "submitted", { submittedAt: "2026-12-01" }), item("b", "submitted", { submittedAt: "2026-12-02" }), item("c", "not_started"), item("d", "overdue")];

  it("counts an open assignment as done once handed in, even from a stale list", () => {
    const station = noelQuizStation(list, "c");
    expect(station).toMatchObject({ pending: true, before: { done: 2, total: 4 }, after: { done: 3, total: 4 } });
    expect(station?.after.trainSlot).toBe((station?.before.trainSlot ?? 0) + 1);
    expect(station?.before.stops.filter((stop) => stop.done)).toHaveLength(2);
  });

  it("does not advance for a redo", () => {
    expect(noelQuizStation(list, "a")).toMatchObject({ pending: false, before: { done: 2 }, after: { done: 2 } });
  });

  it("counts none, one and all, with overdue work still open", () => {
    expect(noelQuizStation([item("a", "overdue")], "a")).toMatchObject({ before: { done: 0, total: 1 }, after: { done: 1, total: 1 } });
    expect(noelQuizStation([item("a", "submitted"), item("b", "submitted")], "b")).toMatchObject({ pending: false, after: { done: 2, total: 2 } });
    expect(noelQuizStation(list, "d")).toMatchObject({ before: { done: 2 }, after: { done: 3, total: 4 } });
  });

  it("has no numbers for self-practice or an assignment outside the list", () => {
    expect(noelQuizStation(list, undefined)).toBeNull();
    expect(noelQuizStation(list, "zzz")).toBeNull();
  });
});
