import { formatViNumber } from "@/domain/student-tier/tiers";
import type { StudentDashboardAssignment, StudentDashboardProfile } from "@/features/elearning/student-dashboard/types/student-dashboard-types";

/** The server's average (percent over every handed-in assignment, not only the loaded page) on the 10-point scale. */
export function serverAverageTen(profile: Pick<StudentDashboardProfile, "averageScore" | "completedAssignments">): { averageTen: string; count: number } | null {
  if (profile.averageScore === null || !profile.completedAssignments) return null;
  return { averageTen: formatViNumber(profile.averageScore / 10), count: profile.completedAssignments };
}

/** Mean of each handed-in assignment's own percent: the same "latest handed-in attempt per assignment" the server averages. */
export function averageOfScored(assignments: StudentDashboardAssignment[]): { percent: number; count: number } | null {
  const scored = assignments.filter((a) => a.score !== null && a.maxScore);
  if (!scored.length) return null;
  const sum = scored.reduce((total, a) => total + (a.score! / a.maxScore!) * 100, 0);
  return { count: scored.length, percent: Math.round(sum / scored.length) };
}
