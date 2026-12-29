import { formatDateTimeVi } from "@/domain/formatters/format-date";
import type { OfficeWork } from "@/features/elearning/student-dashboard/api/office-work-api";

const past = (value: string | null, now: number) => value !== null && Date.parse(value) < now;
const done = (work: OfficeWork) => work.attemptCount > 0 && !(work.kind === "testing" && work.retakeGranted);

/** The tab a practical exam belongs to; same rules as the ERG Exam app. */
export const officeTab = (work: OfficeWork, now: number) => (done(work) ? "submitted" : past(work.dueAt, now) ? "overdue" : "todo");

/** Luyện tập counts the best score, Kiểm tra the newest. */
export const officeScore = (work: OfficeWork) => (work.attemptCount === 0 ? null : work.kind === "testing" ? work.latestScore : work.bestScore);

/** Why the app would refuse to start it; null when it can be opened. */
export function officeBlocked(work: OfficeWork, now: number) {
  if (work.closed) return "Giáo viên đã đóng bài này";
  if (work.openAt && !past(work.openAt, now)) return `Mở lúc ${formatDateTimeVi(work.openAt)}`;
  if (!work.packageVersion) return "Đề chưa có trên ERG LMS, hãy báo giáo viên";
  return work.kind === "testing" && done(work) ? "Bài kiểm tra chỉ được làm 1 lần" : null;
}
