import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const cancellationCallSites = [
  ["components/use-lms-teacher-shell-controller.ts", "loadLmsTeacherHomeworkWorkspace"],
  ["components/homework-progress-page.tsx", "loadLmsAssignmentProgressRoster"],
  ["classroom/components/class-students-workspace.tsx", "loadLmsClassWorkspace"],
  ["api/lms-class-rosters-query.ts", "loadLmsClassRosters"],
  ["components/teaching-schedule/lms-erg-calendar-workspace.tsx", "loadLmsMyTeachingCalendar"],
] as const;

describe("LMS query cancellation policy", () => {
  it.each(cancellationCallSites)("does not drop signal in %s for %s", (relativePath, loader) => {
    const source = fs.readFileSync(
      path.resolve(process.cwd(), "src/features/lms", relativePath),
      "utf8",
    );
    const droppedSignal = new RegExp(`queryFn:\\s*\\(\\)\\s*=>[\\s\\S]{0,120}${loader}`);

    expect(source).not.toMatch(droppedSignal);
    expect(source).toMatch(new RegExp(`queryFn:\\s*\\(\\{\\s*signal\\s*\\}\\)\\s*=>[\\s\\S]{0,120}${loader}`));
  });

  // One class workspace per class at once took every database connection on 29/12 (#642): lists read useLmsClassRosters.
  it("never opens a class workspace inside useQueries", () => {
    const root = path.resolve(process.cwd(), "src");
    const offenders = (fs.readdirSync(root, { recursive: true }) as string[])
      .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
      .filter((file) => {
        const source = fs.readFileSync(path.join(root, file), "utf8");
        return source.includes("useQueries(") && source.includes("loadLmsClassWorkspace(");
      });

    expect(offenders).toEqual([]);
  });
});
