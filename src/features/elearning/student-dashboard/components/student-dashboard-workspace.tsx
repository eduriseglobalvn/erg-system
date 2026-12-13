import { StudentDashboardWorkspaceRuntime } from "@/features/elearning/student-dashboard/components/student-dashboard-workspace-runtime";
import { StudentPreviewPicker } from "@/features/elearning/student-dashboard/components/student-preview-picker";
import { useIsStudentPreview } from "@/platform/auth/hooks/use-student-preview";

/** Staff opening the student portal pick a class first and then use its "Học sinh thử" account like a real student. */
export function StudentDashboardWorkspace() {
  return useIsStudentPreview() ? <StudentPreviewPicker /> : <StudentDashboardWorkspaceRuntime />;
}
