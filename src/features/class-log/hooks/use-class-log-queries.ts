import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { todayInput } from "@/domain/formatters/format-date";

import { classLogQueryKeys } from "../api/class-log-query-keys";
import { confirmLessonLogWeek, loadChanges, loadClassWeek, loadCurriculum, loadSchoolWeekNo, loadTeacherWeek, requestLessonLogReopen } from "../api/class-log-api";
import { queueConfirm, unanswered } from "../api/queued-confirms";
import { lessonLogErrorText } from "../domain/class-log-copy";

export const useTeacherWeek = (weekStart: string, session: string, status: string) =>
  useQuery({
    queryKey: classLogQueryKeys.teacherWeek(weekStart, session, status),
    queryFn: ({ signal }) => loadTeacherWeek({ weekStart, session, status }, signal),
    staleTime: 15_000,
    // A lesson of today unlocks when it begins, also on a screen left open.
    refetchInterval: ({ state }) => state.data?.days.some((day) => day.periods.some((p) => !p.started && p.date === todayInput())) ? 60_000 : false,
  });

export const useClassWeek = (classId: string, weekStart: string) =>
  useQuery({
    queryKey: classLogQueryKeys.classWeek(classId, weekStart),
    queryFn: ({ signal }) => loadClassWeek({ classId, weekStart }, signal),
    enabled: Boolean(classId),
    staleTime: 15_000,
  });

/**
 * The school week number the class log shows, for the timetable screens, so both count from the first day of the
 * school year. Undefined while loading or when it cannot be read: the caller then shows the dates alone.
 */
export const useSchoolWeekNo = (weekStart: string, schoolId = "") =>
  useQuery({
    queryKey: classLogQueryKeys.schoolWeekNo(weekStart, schoolId),
    queryFn: ({ signal }) => loadSchoolWeekNo({ weekStart, schoolId }, signal),
    enabled: Boolean(weekStart),
    retry: false,
    staleTime: 5 * 60_000, // the admin may correct the first day of the school year
  }).data;

export const useChanges = (weekStart: string, classId: string) =>
  useQuery({
    queryKey: classLogQueryKeys.changes(weekStart, classId),
    queryFn: ({ signal }) => loadChanges({ weekStart, classId }, signal),
    staleTime: 15_000,
  });

/** The popup is read only; without a subject id there is nothing to look up, so it shows the "no framework" text. */
export const useCurriculum = (classId: string, subjectId: string, enabled: boolean) =>
  useQuery({
    queryKey: classLogQueryKeys.curriculum(classId, subjectId),
    queryFn: ({ signal }) => loadCurriculum({ classId, subjectId }, signal),
    enabled: enabled && Boolean(classId && subjectId),
    staleTime: 5 * 60_000,
  });

export function useConfirmWeek(weekStart: string) {
  const queryClient = useQueryClient();
  return useMutation({
    networkMode: "always", // offline the library would only hold it in memory, and a reload would lose it
    /** Null when it was kept on the device: the shell sends it once online. */
    mutationFn: async () => {
      try {
        return await confirmLessonLogWeek(weekStart);
      } catch (error) {
        if (unanswered(error) && queueConfirm(weekStart)) return null;
        throw error;
      }
    },
    onSuccess: (stats) => {
      if (stats === null) return void toast.warning("Mất kết nối. Đã ghi nhớ trên máy, có mạng trong hôm nay sẽ tự xác nhận.");
      if (stats?.skippedClosed) toast.warning(`${stats.skippedClosed} tiết thuộc tháng đã chốt nên chưa xác nhận được. Báo Phòng đào tạo mở lại tháng.`);
      return queryClient.invalidateQueries({ queryKey: classLogQueryKeys.all });
    },
    onError: (error) => {
      toast.error(lessonLogErrorText(error));
      void queryClient.invalidateQueries({ queryKey: classLogQueryKeys.all });
    },
  });
}

export function useRequestReopen() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: requestLessonLogReopen,
    onError: (error) => { toast.error(lessonLogErrorText(error)); },
    onSettled: () => queryClient.invalidateQueries({ queryKey: classLogQueryKeys.all }),
  });
}
