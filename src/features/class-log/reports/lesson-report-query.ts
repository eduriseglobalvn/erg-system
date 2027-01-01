import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useMyAccess } from "@/platform/auth/access/my-access";

import { classLogQueryKeys } from "../api/class-log-query-keys";
import { loadLessonReportMatrix, remindLessonReport } from "./lesson-report-api";

export const useLessonReportMatrix = (weekStart: string) =>
  useQuery({
    queryKey: [...classLogQueryKeys.all, "report-matrix", weekStart] as const,
    queryFn: ({ signal }) => loadLessonReportMatrix(weekStart, signal),
    staleTime: 15_000,
  });

export const remindResultText = (sent: number) =>
  sent > 0 ? `Đã nhắc ${sent} giáo viên.` : "Không có giáo viên nào cần nhắc thêm hôm nay.";

export function useRemindTeachers() {
  const { can, loaded } = useMyAccess();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (teacherIds: string[]) => remindLessonReport(teacherIds),
    onSuccess: (sent) => {
      toast.success(remindResultText(sent));
      void queryClient.invalidateQueries({ queryKey: classLogQueryKeys.all });
    },
    onError: () => toast.error("Không gửi được lời nhắc. Thử lại."),
  });
  // The same two names the server asks for; the catalog has no button code for it.
  return { ...mutation, canRemind: !loaded || can("timekeeping.approve") || can("lms.manage") };
}
