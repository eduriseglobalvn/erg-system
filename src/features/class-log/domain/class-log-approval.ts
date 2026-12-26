import { formatDateTimeVi, formatDateVi, formatTimeVi } from "@/domain/formatters/format-date";

import type { ClassLogApproval } from "../api/class-log-api";
import { addDays, shortDateVi } from "./class-log-week";

type ApprovalEvent = ClassLogApproval["events"][number];

const FRIDAY_OFFSET = 4;

/** "21–25/12", "28/12–01/01": Monday to Friday, or to the last period when the week has a weekend lesson. */
export function approvalWeekLabel(weekStart: string, lastDate = "") {
  const friday = addDays(weekStart, FRIDAY_OFFSET);
  const end = lastDate > friday ? lastDate : friday;
  const from = end.slice(5, 7) === weekStart.slice(5, 7) ? weekStart.slice(8, 10) : shortDateVi(weekStart);
  return `${from}–${shortDateVi(end)}`;
}

export const latestApproval = (approval: ClassLogApproval) => approval.events.filter((e) => e.action === "APPROVED").at(-1);

/** "Trần A đã xác nhận sổ đầu bài của giáo viên B tại trường C, tuần 21–25/12, lúc 16:55 25/12/2026". */
export function approvedText(event: ApprovalEvent, who: { teacherName?: string; schoolName: string; week: string }) {
  const teacher = who.teacherName ? ` của giáo viên ${who.teacherName}` : "";
  return `${event.actorName || "Phòng đào tạo"} đã xác nhận sổ đầu bài${teacher} tại trường ${who.schoolName}, tuần ${who.week}, lúc ${formatTimeVi(event.at)} ${formatDateVi(event.at)}`;
}

const actionText: Record<ApprovalEvent["action"], string> = {
  APPROVED: "xác nhận và khoá sổ", REOPEN_REQUESTED: "xin sửa sổ", REOPEN_DECLINED: "từ chối yêu cầu sửa", REOPENED: "mở lại sổ",
};

export const approvalEventText = (event: ApprovalEvent) =>
  `${formatDateTimeVi(event.at)} · ${event.actorName || "—"} ${actionText[event.action]}${event.note ? `: ${event.note}` : ""}`;
