import type { AssignmentRun } from "@/domain/school/classroom-types";
import { formatShortDateTimeVi } from "@/features/lms/api/lms-date-label";

/** Two groups can hold assignments of one name (numbering is per recipients): the due time and head count tell them apart. */
export function runLabel(run: AssignmentRun, runs: readonly AssignmentRun[]) {
  if (runs.filter((other) => other.title === run.title).length < 2) return run.title;
  return [run.title, run.recipientCount ? `${run.recipientCount} em` : "", run.dueAt ? `hạn ${formatShortDateTimeVi(run.dueAt)}` : run.dueLabel].filter(Boolean).join(" · ");
}
