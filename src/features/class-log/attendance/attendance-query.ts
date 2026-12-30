import { useMemo } from "react";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useCurriculumTreeQuery } from "@/features/lms/api/curriculum-tree-api";
import { loadLmsClassRosters } from "@/features/lms/api/lms-class-rosters-api";
import { resolveAcademicRecordIdentity } from "@/features/lms/api/lms-academic-record-query";
import type { OfflineTeachingCommandResult } from "@/features/lms/offline-teaching";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { todayInput } from "@/domain/formatters/format-date";
import { sortByStudentName } from "@/domain/school/student-name-order";

import { loadLessonCurriculum, loadTeacherDayPeriods, saveAttendanceAndLog } from "./attendance-api";
import { attendanceCommand } from "./attendance-offline";
import { attendanceOutbox, attendanceOutboxKey, dropOlderSaves, readAttendanceQueue } from "./attendance-outbox";
import type { AttendanceStudent, LessonLogPeriod, SaveAttendanceAndLogInput } from "./attendance-model";

export const attendanceQueryKeys = {
  curriculum: (classId: string, subjectId: string) => ["class-log", "curriculum", classId, subjectId] as const,
  day: (accountId: string, date: string) => ["class-log", "day-periods", accountId, date] as const,
  roster: (classId: string) => ["class-log", "roster", classId] as const,
};

export const dayPeriodsOptions = (accountId: string, date: string) => queryOptions({
  gcTime: QUERY_POLICIES.offlineCore.gcTime,
  queryFn: ({ signal }) => loadTeacherDayPeriods(date, signal),
  queryKey: attendanceQueryKeys.day(accountId, date),
  staleTime: QUERY_POLICIES.transactional.staleTime,
});

export function useDayPeriodsQuery(date: string) {
  const { accountId } = resolveAcademicRecordIdentity();
  return useQuery({
    ...dayPeriodsOptions(accountId, date),
    // A page opened before the lesson has to unlock by itself when it begins.
    refetchInterval: ({ state }) => (date === todayInput() && state.data?.some((item) => item.started === false) ? 60_000 : false),
  });
}

export function useRosterQuery(classId: string | undefined) {
  return useQuery({
    enabled: Boolean(classId),
    gcTime: QUERY_POLICIES.offlineCore.gcTime,
    queryFn: async ({ signal }): Promise<AttendanceStudent[]> => {
      const [roster] = await loadLmsClassRosters([classId!], false, signal);
      if (!roster) throw new Error("Không tìm thấy lớp để điểm danh.");
      const students = roster.students.items.map((student) => ({ id: student.id, name: student.fullName || student.username || student.studentCode || student.id }));
      return sortByStudentName(students, (student) => student.name);
    },
    queryKey: attendanceQueryKeys.roster(classId ?? ""),
    staleTime: QUERY_POLICIES.reference.staleTime,
  });
}

/** The popup/dropdown source: KCT rows of the class subject. Uses the period's subject id; falls back to matching by name when it is missing. */
export function useCurriculumRows(classId: string | undefined, subjectName: string | undefined, periodSubjectId?: string | null) {
  const tree = useCurriculumTreeQuery();
  const subjectId = useMemo(
    () => periodSubjectId ?? tree.data?.subjects?.find((item) => item.subject.name === subjectName)?.subject.id,
    [periodSubjectId, subjectName, tree.data],
  );
  return useQuery({
    enabled: Boolean(classId && subjectId),
    queryFn: ({ signal }) => loadLessonCurriculum(classId!, subjectId!, signal),
    queryKey: attendanceQueryKeys.curriculum(classId ?? "", subjectId ?? ""),
    staleTime: QUERY_POLICIES.reference.staleTime,
  });
}

export type SaveResult = OfflineTeachingCommandResult<LessonLogPeriod>;

const NONE: string[] = [];

/** Saves kept on this device: how many wait for the network and which ones the server refused. */
export function useAttendanceQueue() {
  const scope = resolveAcademicRecordIdentity();
  const query = useQuery({
    networkMode: "always",
    queryFn: () => readAttendanceQueue(scope),
    queryKey: attendanceOutboxKey(scope.accountId),
    staleTime: 0,
  });
  const queryClient = useQueryClient();
  const discard = async (id: string) => {
    await attendanceOutbox(scope)?.discard(id);
    await queryClient.invalidateQueries({ queryKey: attendanceOutboxKey(scope.accountId) });
  };
  return { discard, refused: query.data?.refused ?? [], waiting: query.data?.waiting ?? NONE };
}

/** Save through the offline outbox. The shell (`TeacherOfflineSync`) replays the queue once the device is back online. */
export function useSaveAttendanceAndLog() {
  const queryClient = useQueryClient();
  const scope = resolveAcademicRecordIdentity();
  const { accountId } = scope;
  return useMutation({
    meta: { silent: true },
    mutationFn: async (input: SaveAttendanceAndLogInput): Promise<SaveResult> => {
      const outbox = attendanceOutbox(scope);
      if (!outbox) return { idempotencyKey: "", operationId: "", status: "confirmed", value: await saveAttendanceAndLog(input) };
      const command = attendanceCommand(input);
      const result = await outbox.execute<typeof command.payload, LessonLogPeriod>({
        ...command,
        send: ({ expectedVersion }) => saveAttendanceAndLog({ ...input, expectedVersion }),
      });
      await dropOlderSaves(outbox, command.entityId, result.status === "pending" ? result.mutation.id : undefined);
      return result;
    },
    mutationKey: ["class-log", "mutation", "attendance-save"] as const,
    networkMode: "always", // offline the library would hold the save in memory instead of letting the outbox keep it
    onSuccess: (result, { date }) => {
      if (result.status !== "confirmed") return;
      // Shown even when the reload below fails: the page must not fall back to the marks from before the save.
      const { value } = result;
      queryClient.setQueryData<LessonLogPeriod[]>(attendanceQueryKeys.day(accountId, date), (day) => day?.map((item) => (item.eventId === value.eventId && item.periodNo === value.periodNo ? value : item)));
    },
    onSettled: async (result, _error, { date }) => {
      await queryClient.invalidateQueries({ queryKey: attendanceOutboxKey(accountId) });
      if (result?.status !== "pending") await queryClient.invalidateQueries({ queryKey: ["class-log", "day-periods", accountId, date] });
    },
  });
}
