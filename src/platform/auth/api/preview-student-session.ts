import { authApi } from "@/platform/auth/api/auth-api";
import { saveServerAuthSession } from "@/platform/auth/api/auth-storage";
import { beginPreviewStudent, endPreviewStudent } from "@/platform/auth/api/auth-token-storage";
import { studentPath } from "@/platform/workspaces/workspace-paths";

/**
 * "Xem như học sinh": sign this tab in as the class's hidden test student and open the real student portal.
 * The teacher session stays stored; the API call runs on it because any running preview is ended first.
 */
export async function startPreviewStudent(classId: string, label: string, reset = false) {
  endPreviewStudent();
  const result = await authApi.previewStudentSession(classId, reset);
  beginPreviewStudent(classId, label);
  saveServerAuthSession(result, false, "lms");
  window.location.assign(studentPath("/"));
}

/** Leave the test student; the tab is the teacher again. */
export function exitPreviewStudent(href: string) {
  endPreviewStudent();
  window.location.assign(href);
}
