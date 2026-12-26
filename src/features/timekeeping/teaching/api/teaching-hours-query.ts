import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { QUERY_POLICIES } from "@/lib/query-policy";
import { shiftPeriod } from "../../components/my-timesheet/timesheet-summary";
import { allPages } from "../domain/total-columns";
import { timekeepingTeachingApi, teachingKeys, type ConfirmTeachingCommand, type TeachingRole } from "../../api/timekeeping-teaching-api";

/** "Công của tôi" of one month. A teacher without teaching gets an empty month; the page hides the tab then. */
export function useMyTeachingMonth(month: string) {
  return useQuery({
    queryKey: teachingKeys.myMonth(month),
    queryFn: ({ signal }) => timekeepingTeachingApi.myMonth(month, signal),
    staleTime: QUERY_POLICIES.sensitive.staleTime,
    gcTime: QUERY_POLICIES.sensitive.gcTime,
    retry: false,
  });
}

/** Confirm and report-issue: both answer with the new confirmation, so the month is simply refetched. */
export function useMyTeachingActions(month: string) {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: teachingKeys.myMonth(month) });
  const confirm = useMutation({
    mutationFn: (body: ConfirmTeachingCommand) => timekeepingTeachingApi.confirm(month, body),
    onSettled: refresh,
    meta: { silent: true },
  });
  const issue = useMutation({
    mutationFn: (note: string) => timekeepingTeachingApi.reportIssue(month, { note }),
    onSettled: refresh,
    meta: { silent: true },
  });
  return { confirm, issue };
}

/** All of the teacher's periods of a month: the column filters work on the whole list, not on one page. */
export function useMyTeachingPeriods(month: string, role: TeachingRole, enabled: boolean) {
  return useQuery({
    queryKey: teachingKeys.myPeriods(month, role),
    queryFn: ({ signal }) => allPages((page) => timekeepingTeachingApi.myPeriods(month, role, page, signal)),
    enabled,
    staleTime: QUERY_POLICIES.sensitive.staleTime,
    gcTime: QUERY_POLICIES.sensitive.gcTime,
  });
}

/** The year's periods from the export endpoint, which has no pages: the detail tab filters and pages them itself. */
export function useTeachingExport(year: number, schoolId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: teachingKeys.adminExport(year, schoolId),
    queryFn: ({ signal }) => timekeepingTeachingApi.adminExport(year, schoolId, signal),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: QUERY_POLICIES.transactional.staleTime,
    gcTime: QUERY_POLICIES.transactional.gcTime,
  });
}

export function useTeachingMonthSheet(month: string, role: TeachingRole, enabled = true) {
  return useQuery({
    queryKey: teachingKeys.adminMonth(month, role),
    queryFn: ({ signal }) => timekeepingTeachingApi.adminMonth(month, role, signal),
    enabled,
    staleTime: QUERY_POLICIES.sensitive.staleTime,
    gcTime: QUERY_POLICIES.sensitive.gcTime,
  });
}

/**
 * Teachers who have not confirmed the month that just ended, for the admin menu badge: the running month is still
 * collecting periods (nothing to confirm or close yet), and a closed month needs nobody. Silent on error: the badge just disappears.
 */
export function useUnconfirmedTeachersCount(today: string, enabled: boolean) {
  const month = shiftPeriod(today.slice(0, 7), -1);
  return useQuery({
    queryKey: teachingKeys.adminMonth(month, "MAIN"),
    queryFn: ({ signal }) => timekeepingTeachingApi.adminMonth(month, "MAIN", signal),
    select: (sheet) => (sheet.status === "CLOSED" ? 0 : Math.max(0, (sheet.teacherCount ?? 0) - (sheet.confirmedCount ?? 0))),
    enabled,
    retry: false,
    meta: { silent: true },
    staleTime: QUERY_POLICIES.sensitive.staleTime,
    gcTime: QUERY_POLICIES.sensitive.gcTime,
  });
}

export function useCloseTeachingMonth(month: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => timekeepingTeachingApi.closeMonth(month),
    onSettled: () => client.invalidateQueries({ queryKey: teachingKeys.root }),
    meta: { silent: true },
  });
}
