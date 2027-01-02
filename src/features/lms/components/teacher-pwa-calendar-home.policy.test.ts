import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("Teacher PWA calendar and action-button policy", () => {
  it("defines the ERG blue token family used by mobile action buttons", () => {
    const source = readFileSync(resolve("src/styles/globals.css"), "utf8");

    expect(source).toContain("--erg-blue:");
    expect(source).toContain("--erg-blue-hover:");
    expect(source).toContain("--erg-blue-light:");
    expect(source).toContain("--erg-blue-ring:");
  });

  it("keeps the quick-assign action on themed MUI buttons", () => {
    const view = readFileSync(resolve("src/features/lms/components/exercise-bank/exercise-bank-view.tsx"), "utf8");
    const source = view + readFileSync(resolve("src/features/lms/components/exercise-bank/exercise-card.tsx"), "utf8");

    expect(source).toContain("onAssign(exercise.title)");
    expect(source).toContain('variant="contained"');
    expect(source).not.toMatch(/className\s*=/);
  });

  it("keeps the teacher calendar responsive: mobile day list, desktop week view", () => {
    const source = readFileSync(resolve("src/features/lms/components/teaching-schedule/lms-erg-calendar-workspace.tsx"), "utf8");

    expect(source).toContain("useLmsMobileBreakpoint");
    expect(source).toContain("TeacherMobileDay");
    expect(source).toContain("TeacherWeekGrid");
  });

  it("exposes a stable calendar workspace test hook", () => {
    const source = readFileSync(resolve("src/components/shared/erg-calendar-workspace-shell.tsx"), "utf8");

    expect(source).toContain('data-testid="erg-calendar-workspace"');
    expect(source).toContain("data-calendar-mode={mode}");
  });
});
