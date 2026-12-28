import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { UNSENT_TOAST } from "@/features/class-log/attendance/attendance-copy";
import { readAttendanceQueue, replayAttendance } from "@/features/class-log/attendance/attendance-outbox";
import { classLogQueryKeys } from "@/features/class-log/api/class-log-query-keys";
import { replayConfirms } from "@/features/class-log/api/queued-confirms";
import { replayEntryDrafts } from "@/features/class-log/hooks/lesson-log-drafts";
import { shortDateVi } from "@/features/class-log/domain/class-log-week";
import { resolveAcademicRecordIdentity } from "@/features/lms/api/lms-academic-record-query";
import { sendLostTaps } from "@/features/timekeeping/api/lost-punches";
import { teacherPath } from "@/platform/workspaces/workspace-paths";

const EVERY_MS = 60_000;

/** Sends what a teacher did without a network, on any page: attendance, the class log, «Xác nhận» of a week, and the time of lost punches. */
export function TeacherOfflineSync() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    const scope = resolveAcademicRecordIdentity();
    const warn = (date?: string) => toast.error("Có điểm danh chưa vào hệ thống. Dữ liệu vẫn giữ trên máy này.", {
      action: { label: "Xem", onClick: () => void navigate({ href: teacherPath(`/attendance${date ? `?date=${date}` : ""}`) }) },
      duration: Infinity,
      id: UNSENT_TOAST,
    });
    const run = async () => {
      if (!navigator.onLine) return;
      void sendLostTaps();
      // In this order: the log and the attendance are written before the week that holds them is confirmed.
      const refused = await replayAttendance(scope, queryClient);
      const entries = await replayEntryDrafts();
      const weeks = await replayConfirms();
      if (refused) warn((await readAttendanceQueue(scope)).refused.at(-1)?.input.date);
      if (entries.sent) await queryClient.invalidateQueries({ queryKey: classLogQueryKeys.all });
      if (entries.refused) toast.error("Có nhận xét hoặc tiết thực tế chưa vào sổ đầu bài. Nội dung vẫn giữ trên máy, mở «Sổ đầu bài» để xem lại.", { duration: Infinity, id: "lesson-log-unsent" });
      if (weeks.confirmed.length) {
        toast.success(`Đã xác nhận sổ đầu bài tuần ${weeks.confirmed.map(shortDateVi).join(", ")}.`);
        await queryClient.invalidateQueries({ queryKey: classLogQueryKeys.all });
      }
      if (weeks.refused.length) {
        toast.error(`Chưa xác nhận được sổ đầu bài tuần ${weeks.refused.map(shortDateVi).join(", ")}. Mở «Sổ đầu bài» và bấm xác nhận lại.`, { duration: Infinity });
      }
    };
    const start = () => void run().catch(() => undefined); // storage blocked: the pages themselves say so when saving
    start();
    // What an earlier visit left refused is still not in the system.
    void readAttendanceQueue(scope).then(({ refused }) => { if (refused.length) warn(refused.at(-1)?.input.date); }).catch(() => undefined);
    window.addEventListener("online", start);
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") start(); }, EVERY_MS);
    return () => {
      window.removeEventListener("online", start);
      window.clearInterval(timer);
    };
  }, [navigate, queryClient]);

  return null;
}
