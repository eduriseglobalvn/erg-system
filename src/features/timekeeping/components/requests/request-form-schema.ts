import type { RequestCommand } from "../../api/timekeeping-types";

export type DayPart = NonNullable<RequestCommand["part"]>;
export type ExplanationReason = NonNullable<RequestCommand["explanationReason"]>;
export type LeaveKindValue = NonNullable<RequestCommand["leaveKind"]>;

export type LeaveFormValues = { kind: LeaveKindValue; from: string; to: string; part: DayPart; reason: string };
export type ExplanationFormValues = { date: string; reason: ExplanationReason; proposedIn: string; proposedOut: string; note: string };

type Errors<T> = Partial<Record<keyof T, string>>;

/** Checks the date range and reason; also used by the WFH and business-trip forms (only `from`, `to`, `part`, `reason` count). */
export function validateLeave(v: Pick<LeaveFormValues, "from" | "to" | "part" | "reason">): Errors<LeaveFormValues> {
  const errors: Errors<LeaveFormValues> = {};
  if (!v.from) errors.from = "Chọn ngày bắt đầu";
  if (!v.to) errors.to = "Chọn ngày kết thúc";
  else if (v.from && v.to < v.from) errors.to = "Ngày kết thúc phải sau ngày bắt đầu";
  else if (v.part !== "FULL" && v.from !== v.to) errors.part = "Nghỉ buổi sáng hoặc buổi chiều chỉ áp dụng cho một ngày";
  if (!v.reason.trim()) errors.reason = "Nhập lý do";
  return errors;
}

/** The missing time is always needed: without it an approval would not give the day back. The monthly limit and the day window are the admin's settings: only the server judges them. */
export function validateExplanation(v: ExplanationFormValues, missing: "IN" | "OUT" | "TIMING" = "OUT"): Errors<ExplanationFormValues> {
  const errors: Errors<ExplanationFormValues> = {};
  if (!v.date) errors.date = "Chọn ngày giải trình";
  if (missing === "TIMING" && !v.note.trim()) errors.note = "Nhập lý do đi muộn, về sớm";
  if (missing === "IN" && !v.proposedIn) errors.proposedIn = "Chọn giờ vào đề nghị";
  if (missing === "OUT" && !v.proposedOut) errors.proposedOut = "Chọn giờ ra đề nghị";
  return errors;
}

export const hasErrors = (errors: object) => Object.keys(errors).length > 0;
