import { expect, it } from "vitest";

import type { AssignmentRun } from "@/domain/school/classroom-types";
import { runLabel } from "./assignment-run-label";

it("adds the head count and due time only when two assignments share a name", () => {
  const run = (title: string, recipientCount: number) => ({ title, recipientCount, dueAt: "2026-12-30T10:00:00Z", dueLabel: "" }) as AssignmentRun;
  const [a, b, other] = [run("Unit 1", 30), run("Unit 1", 5), run("Unit 2", 30)];
  expect(runLabel(other, [a, b, other])).toBe("Unit 2");
  expect(runLabel(a, [a, b, other])).toContain("Unit 1 · 30 em · hạn ");
  expect(runLabel(a, [a, b, other])).not.toBe(runLabel(b, [a, b, other]));
});
