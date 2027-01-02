import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ReportsPanel } from "./reports-panel";
import { completionBand, completionRows, filterRunsByPeriod, scoreBands, studentsNeedingSupport, summarizeRuns, topStudents } from "./reports-panel-data";
import type { AssignmentRun, ClassroomStudent } from "@/domain/school/classroom-types";

const run = (id: string, dueAt: string | null, completionRate = 50): AssignmentRun => ({
  activeClasses: 1, completionRate, dueAt, dueLabel: "Hạn 05/11/2026", id, inProgressCount: 0, needsReviewCount: 0,
  subjectLabel: "Toán", submittedCount: 0, targetLevel: "9A1", title: `Bài ${id}`,
});

describe("ReportsPanel", () => {
  it("uses MUI instead of Tailwind", () => {
    const source = readFileSync(resolve("src/features/lms/components/reports-panel.tsx"), "utf8");
    expect(source).not.toContain("className=");
  });

  it("renders the title and an empty state when there is no assignment data", () => {
    render(<ReportsPanel selectedSchoolName="ERG School" />);
    expect(screen.getByRole("heading", { name: "Báo cáo lớp" })).toBeVisible();
    expect(screen.getByText(/ERG School/)).toBeVisible();
    expect(screen.getByText("Chưa có bài giao trong kỳ này")).toBeVisible();
  });
});

describe("reports data helpers", () => {
  const now = new Date("2026-11-05T00:00:00Z");

  it("filters runs by due date and keeps runs without one", () => {
    const runs = [run("a", "2026-11-01T00:00:00Z"), run("b", "2026-08-01T00:00:00Z"), run("c", null)];
    expect(filterRunsByPeriod(runs, "30", now).map((r) => r.id)).toEqual(["a", "c"]);
    expect(filterRunsByPeriod(runs, "all", now)).toHaveLength(3);
  });

  it("reads the due date, not its dd/MM label, which a browser takes as a month first (#543)", () => {
    const early = { ...run("a", "2026-11-03T10:00:00Z"), dueLabel: "03/11/2026 17:00" };
    expect(filterRunsByPeriod([early], "7", now)).toEqual([early]);
  });

  it("builds one row per assignment, newest first, with the whole title", () => {
    const long = { ...run("b", "2026-11-03T18:00:00Z", 140), title: "Chủ đề 1: Máy tính và cộng đồng, bài luyện tập số 2" };
    const rows = completionRows([run("a", "2026-11-01T00:00:00Z"), long, run("c", null)]);
    expect(rows.map((row) => row.id)).toEqual(["c", "b", "a"]);
    expect(rows[1]).toEqual({ due: "04/11", id: "b", rate: 100, title: long.title });
  });

  it("summarizes runs and bands completion rates", () => {
    expect(summarizeRuns([])).toEqual({ average: null, count: 0, good: 0, submitted: 0 });
    const summary = summarizeRuns([{ ...run("a", "", 90), submittedCount: 3 }, run("b", "", 40)]);
    expect(summary).toEqual({ average: 65, count: 2, good: 1, submitted: 3 });
    expect([completionBand(80), completionBand(79), completionBand(49)]).toEqual(["good", "fair", "low"]);
  });

  it("lists students who average under 50% weakest first, without those who handed nothing in", () => {
    const make = (id: string, completedAssignments: number, averageScore: number) => ({ id, name: id, averageScore, completedAssignments }) as ClassroomStudent;
    const list = studentsNeedingSupport([make("x", 2, 40), make("new", 0, 0), make("y", 3, 80), make("z", 1, 20)]);
    expect(list.map((s) => s.id)).toEqual(["z", "x"]);
  });

  it("counts scored students per range and lists the best ones, leaving out who handed nothing in", () => {
    const make = (id: string, completedAssignments: number, averageScore: number) => ({ id, name: id, averageScore, completedAssignments }) as ClassroomStudent;
    const list = [make("new", 0, 0), make("low", 1, 49), make("mid", 2, 50), make("good", 3, 80), make("best", 1, 100)];
    expect(scoreBands(list).map((band) => band.count)).toEqual([1, 1, 0, 0, 2]);
    expect(topStudents(list).map((student) => student.id)).toEqual(["best", "good", "mid"]);
  });
});
