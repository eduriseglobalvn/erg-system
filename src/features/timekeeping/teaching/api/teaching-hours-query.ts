import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { employeeManagementQueryKeys, listEmployees } from "@/features/employee-management/api/employee-management-api";
import { TEACHER_ROLE } from "@/features/employee-management/lib/teacher-type";
import type { EmployeeList } from "@/features/employee-management/types/employee-management";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { shiftPeriod } from "../../components/my-timesheet/timesheet-summary";
import { timekeepingTeachingApi, teachingKeys, type ConfirmTeachingCommand, type TeachingPeriodsParams, type TeachingRole } from "../../api/timekeeping-teaching-api";

const TEACHERS = { role: TEACHER_ROLE, limit: 100 } as const;

/** Every teacher account for the «Giáo viên» filter, INACTIVE ones too (they taught in past months), read page by page. */
export function useTeachingTeachers(enabled: boolean) {
  return useQuery({
    queryKey: [...employeeManagementQueryKeys.list(getDefaultTenantId(), { ...TEACHERS, page: 1 }), "all-pages"],
    queryFn: async ({ signal }) => {
      const users: EmployeeList["users"] = [];
      for (let page = 1; ; page += 1) {
        const data = await listEmployees({ ...TEACHERS, page }, signal);
        users.push(...data.users);
        if (!data.users.length || users.length >= data.meta.total) return users;
      }
    },
    enabled,
    // Without `users.read` the filter just keeps «Tất cả».
    meta: { silent: true },
  });
}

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

export function useMyTeachingPeriods(month: string, role: TeachingRole, page: number, enabled: boolean) {
  return useQuery({
    queryKey: teachingKeys.myPeriods(month, role, page),
    queryFn: ({ signal }) => timekeepingTeachingApi.myPeriods(month, role, page, signal),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: QUERY_POLICIES.sensitive.staleTime,
    gcTime: QUERY_POLICIES.sensitive.gcTime,
  });
}

export function useTeachingPeriods(params: TeachingPeriodsParams, enabled = true) {
  return useQuery({
    queryKey: teachingKeys.periods(params),
    queryFn: ({ signal }) => timekeepingTeachingApi.adminPeriods(params, signal),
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
    mutationFn: (force: boolean) => timekeepingTeachingApi.closeMonth(month, force),
    onSettled: () => client.invalidateQueries({ queryKey: teachingKeys.root }),
    meta: { silent: true },
  });
}

export function useReopenTeachingMonth(month: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (reason: string) => timekeepingTeachingApi.reopenMonth(month, reason),
    onSettled: () => client.invalidateQueries({ queryKey: teachingKeys.root }),
    meta: { silent: true },
  });
}
