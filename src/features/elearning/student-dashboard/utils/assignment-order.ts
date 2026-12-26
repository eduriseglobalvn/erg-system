import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";

/** The order the seasonal pictures count in: handed in oldest first, then what is left with overdue work next, as in the list under them. */
export function assignmentOrder(completed: StudentDashboardAssignment[], open: StudentDashboardAssignment[]) {
  return {
    passed: [...completed].sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? "")),
    next: [...open].sort((a, b) => Number(b.status === "overdue") - Number(a.status === "overdue")),
  };
}
