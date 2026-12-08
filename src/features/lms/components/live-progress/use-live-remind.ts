import { toast } from "sonner";

import { formatTimeVi } from "@/domain/formatters/format-date";
import { useLiveReminders, useSendReminders, type ReminderResponse } from "@/features/lms/api/lms-live-progress-api";

/** One line for the toast: how many were reminded, how many were reminded too recently, how many were skipped. */
export function reminderSummary(response: ReminderResponse) {
  const results = response.results ?? [];
  const count = (status: string) => results.filter((result) => result.status === status).length;
  const sent = count("sent");
  const limited = count("rate_limited");
  const skipped = count("skipped");
  return [
    sent ? `Đã nhắc ${sent} em` : "Chưa nhắc em nào",
    limited ? `${limited} em vừa được nhắc, nhắc lại sau 10 phút` : "",
    skipped ? `${skipped} em đã nộp hoặc chưa có tài khoản` : "",
  ].filter(Boolean).join(" · ");
}

/**
 * "Nhắc": sends the reminder (in-app + push) straight away to the students given who have not handed in. The
 * server re-checks each one and allows one reminder per student per assignment per 10 minutes.
 */
export function useLiveRemind(assignmentId: string | null, rows: ReadonlyArray<{ id: string; status: string }>) {
  const send = useSendReminders(assignmentId);
  const reminders = useLiveReminders(assignmentId);
  const pending = rows.filter((row) => row.status !== "completed");
  const remindedAt = (studentId: string) => reminders.data?.remindedAt?.[studentId];

  const sendTo = (studentIds: string[]) =>
    send.mutate(studentIds, {
      onError: () => toast.error("Không gửi được lời nhắc. Thử lại sau."),
      onSuccess: (response) => toast.success(reminderSummary(response)),
    });

  return {
    disabledReason: assignmentId && pending.length ? "" : "Không có học sinh nào chưa nộp.",
    isPending: send.isPending,
    remind: () => sendTo(pending.map((row) => row.id)),
    /** "Nhắc em" on one row of "Cả lớp". */
    remindOne: (studentId: string) => sendTo([studentId]),
    /** "Đã nhắc lúc HH:mm", or "" when the student was not reminded. */
    remindedLabel: (studentId: string) => {
      const at = remindedAt(studentId);
      return at ? `Đã nhắc lúc ${formatTimeVi(at)}` : "";
    },
  };
}

export type LiveRemind = ReturnType<typeof useLiveRemind>;
