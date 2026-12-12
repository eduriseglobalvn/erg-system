import { studentPath, teacherPath } from "@/platform/workspaces/workspace-paths";

import type { NotificationFeedItem } from "../api/notification-types";

export type NotificationWorkspace = "admin" | "teacher" | "student";

type TargetSource = Pick<NotificationFeedItem, "actionUrl" | "data" | "sourceId" | "sourceType">;

/** Session portal → workspace, as in workspace-notification-portal (admin = lcms, teacher = lms, student = elearning). */
export function notificationWorkspaceOfPortal(portal: string): NotificationWorkspace | undefined {
  if (portal === "lcms") return "admin";
  if (portal === "lms") return "teacher";
  if (portal === "elearning") return "student";
  return undefined;
}

/**
 * The in-app screen a notification is about, or null. The backend's own relative actionUrl wins; LMS events
 * (actionUrl null) are routed by sourceType: a hand-in / low score ("attempt") or a deadline ("assignment") opens
 * the teacher's progress view of that assignment, a new / due assignment opens the student's assignments tab.
 */
export function resolveNotificationTarget(notification: TargetSource, workspace: NotificationWorkspace | undefined): string | null {
  const url = notification.actionUrl?.trim();
  // Only same-origin app paths; "//host" and absolute URLs would leave the app.
  if (url && url.startsWith("/") && !url.startsWith("//") && !url.includes("\\")) return url;
  const assignmentId = String(notification.data?.assignmentId ?? (notification.sourceType === "assignment" ? notification.sourceId ?? "" : "")).trim();
  if (!assignmentId || (notification.sourceType !== "attempt" && notification.sourceType !== "assignment")) return null;
  if (workspace === "teacher") {
    // classId switches the teacher shell to the assignment's class; without it the page falls back to the selected class.
    const classId = String(notification.data?.classId ?? "").trim();
    const classParam = classId ? `&classId=${encodeURIComponent(classId)}` : "";
    return `${teacherPath("/homework/progress")}?assignmentId=${encodeURIComponent(assignmentId)}${classParam}`;
  }
  if (workspace === "student") return `${studentPath("/")}?tab=assignments`;
  return null;
}
