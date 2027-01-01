import { weekdayLong } from "../../teaching/domain/teaching-model";
import type { SchoolAssignmentStatus, SchoolSlot } from "../../api/timekeeping-types";

export const slotText = (slot: SchoolSlot) =>
  [weekdayLong(slot.weekday), `${slot.start}–${slot.end}`, slot.className, slot.subjectName].filter(Boolean).join(" · ");

export const MISSING_SLOT = "Tiết này không còn trong lịch";

export const ASSIGNMENT_STATUS: Record<SchoolAssignmentStatus, { label: string; tone: "success" | "info" | "neutral" | "warning" }> = {
  ACTIVE: { label: "Đang áp dụng", tone: "success" },
  UPCOMING: { label: "Sắp áp dụng", tone: "info" },
  ENDED: { label: "Đã hết hạn", tone: "neutral" },
  STOPPED: { label: "Đã dừng", tone: "warning" },
};

export type AssignmentForm = { userId: string; schoolId: string; slotIds: string[]; from: string; to: string };

type Dates = { today: string; started: boolean; lessonsChange: boolean };

function dateProblem({ from, to }: AssignmentForm, { today, started, lessonsChange }: Dates) {
  if (!from || !to) return "Chọn từ ngày và đến ngày";
  // A started assignment's first day is locked, so only its end can be wrong.
  if (!started && from < today) return "Ngày bắt đầu phải từ hôm nay";
  if (started && to < today) return "Đến ngày phải từ hôm nay";
  if (lessonsChange && to <= today) return "Đổi tiết áp dụng từ ngày mai, nên Đến ngày phải từ ngày mai";
  return to < from ? "Đến ngày phải sau hoặc bằng Từ ngày" : "";
}

export function validateAssignment(form: AssignmentForm, dates: Dates) {
  return {
    userId: form.userId ? "" : "Chọn một người",
    slotIds: form.slotIds.length ? "" : "Chọn ít nhất một tiết",
    dates: dateProblem(form, dates),
  };
}
