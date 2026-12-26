import type { NewYearPhase, Season } from "@/domain/seasonal/new-year-season";
import type { NoelPhase } from "@/domain/seasonal/noel-season";
import type { QuizStation } from "@/domain/seasonal/quiz-season";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { isHandedIn } from "@/features/elearning/student-dashboard/utils/assignment-board";
import { journeyAt, noelJourney } from "@/features/elearning/student-dashboard/utils/noel-journey";
import type { ElearningViewerSession } from "@/platform/auth/api/elearning-viewer-session";

/**
 * The one decision on whether the homework player is decorated: a signed-in student, in season, on homework
 * (kind PRACTICE) or self-practice (no assignment id). A test, an unknown kind or a staff preview is left plain.
 * Games, portable packages, the desktop exam player and the editor never ask: they pass no decoration.
 */
export function isNoelQuizDecorated({ phase, viewer, preview, assignment }: {
  phase: NoelPhase | NewYearPhase | Season | null;
  viewer: Pick<ElearningViewerSession, "viewerKind" | "learnerPortal"> | null;
  preview: boolean;
  assignment: { id?: string; kind?: StudentDashboardAssignment["kind"] };
}) {
  const student = viewer?.viewerKind === "student" || Boolean(viewer?.learnerPortal);
  return Boolean(phase) && !preview && student && (!assignment.id || assignment.kind === "PRACTICE");
}

/** Where this assignment stands on the line; null when it is not in the loaded list (or is self-practice). */
export function noelQuizStation(assignments: StudentDashboardAssignment[], assignmentId: string | undefined, more = false): QuizStation | null {
  const current = assignments.find((item) => item.id === assignmentId);
  if (!current) return null;
  const completed = assignments.filter(isHandedIn);
  const open = assignments.filter((item) => !isHandedIn(item));
  const pending = !isHandedIn(current);
  // Counted as handed in whatever the cache says; the far-future time puts it last among the passed stops.
  const after = pending
    ? noelJourney([...completed, { ...current, status: "submitted", submittedAt: "9999" }], open.filter((item) => item !== current), more)
    : noelJourney(completed, open, more);
  return { before: pending ? journeyAt(after, after.done - 1) : after, after, pending };
}
