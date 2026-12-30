import type { SchoolAssignmentStatus, SchoolSlot } from "../../api/timekeeping-types";

const weekdayVi = (weekday: number) => (weekday === 7 ? "Chủ nhật" : `Thứ ${weekday + 1}`);

export const slotText = (slot: SchoolSlot) =>
  [weekdayVi(slot.weekday), `${slot.start}–${slot.end}`, slot.className, slot.subjectName].filter(Boolean).join(" · ");

export const MISSING_SLOT = "Tiết này không còn trong lịch";

export const ASSIGNMENT_STATUS: Record<SchoolAssignmentStatus, { label: string; tone: "success" | "info" | "neutral" | "warning" }> = {
  ACTIVE: { label: "Đang áp dụng", tone: "success" },
  UPCOMING: { label: "Sắp áp dụng", tone: "info" },
  ENDED: { label: "Đã hết hạn", tone: "neutral" },
  STOPPED: { label: "Đã dừng", tone: "warning" },
};

export type AssignmentForm = { userId: string; schoolId: string; slotIds: string[]; from: string; to: string };

/** `today`: the earliest start allowed; "" once the assignment has started (its date is locked). */
export function validateAssignment(form: AssignmentForm, today: string) {
  return {
    userId: form.userId ? "" : "Chọn một người",
    slotIds: form.slotIds.length ? "" : "Chọn ít nhất một tiết",
    dates: !form.from || !form.to ? "Chọn từ ngày và đến ngày" : form.from < today ? "Ngày bắt đầu phải từ hôm nay" : form.to < form.from ? "Đến ngày phải sau hoặc bằng Từ ngày" : "",
  };
}
