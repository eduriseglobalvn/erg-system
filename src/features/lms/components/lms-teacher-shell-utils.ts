import type { MenuItem } from "@/components/portal/ErgPortalLayout";
import type { AssignmentRun } from "@/domain/school/classroom-types";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import { getPersistedJsonValue, setPersistedJsonValue } from "@/stores/persisted-store";

const TEACHER_SCOPE_STORAGE_KEY = "erg:lms-teacher-scope:v1";

/** The school and class picked in the header, kept across reloads. */
export const readTeacherScope = () => getPersistedJsonValue<{ schoolId?: string; classId?: string }>(TEACHER_SCOPE_STORAGE_KEY, {});
export const saveTeacherScope = (schoolId: string, classId: string) => setPersistedJsonValue(TEACHER_SCOPE_STORAGE_KEY, { schoolId, classId });

export function resolveLmsTeacherRuns({
  apiBacked,
  createdRuns,
  fallbackRuns,
  workspaceRuns,
}: {
  apiBacked: boolean;
  createdRuns: AssignmentRun[];
  fallbackRuns: AssignmentRun[];
  workspaceRuns: AssignmentRun[];
}) {
  if (apiBacked) return workspaceRuns;
  return [...createdRuns, ...(workspaceRuns.length ? workspaceRuns : fallbackRuns)];
}

/** The session bootstrap only knows class names, not rosters: never print its placeholder 0 as a head count. */
export function knownStudentCount(classroom?: { metricsAvailable?: boolean; studentCount: number }) {
  return classroom && classroom.metricsAvailable !== false ? classroom.studentCount : undefined;
}

const SCHEDULE_NOTIFICATION_KINDS = new Set(["SCHEDULE_PUBLISHED", "SCHEDULE_CHANGED", "SCHEDULE_CANCELLED"]);

/** Moi thong bao lich day (cong bo, doi tiet, huy/nghi) deu phai lam moi lich cua giao vien. */
export function isScheduleNotification(payload: unknown) {
  if (!payload || typeof payload !== "object") return false;
  const record = payload as Record<string, unknown>;
  const isKind = (value: unknown) => typeof value === "string" && SCHEDULE_NOTIFICATION_KINDS.has(value);
  if (isKind(record.eventType)) return true;
  const data = record.data;
  return Boolean(data && typeof data === "object" && isKind((data as Record<string, unknown>).eventType));
}

/** Attendance follows the timetable period, not the header class (BUG-UI-004), so the header class picker is hidden there. */
export function headerClassPickerApplies(pathname: string) {
  // Tin nhắn has its own «Lớp» filter (with «Tất cả lớp»).
  return ![teacherPath("/attendance"), teacherPath("/messages"), teacherPath("/reported-messages")].some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/** Puts unread counts on menu items by id; a branch shows its child's badge too, since it is closed by default. */
export function withUnreadBadges(items: MenuItem[], counts: Record<string, number>): MenuItem[] {
  return items.map((item) => {
    const children = item.children && withUnreadBadges(item.children, counts);
    const count = counts[item.id ?? ""] ?? 0;
    const badge = count > 0 ? (count > 99 ? "99+" : String(count)) : children?.find((child) => counts[child.id ?? ""] && child.badge)?.badge;
    return badge ? { ...item, badge, children } : item;
  });
}
