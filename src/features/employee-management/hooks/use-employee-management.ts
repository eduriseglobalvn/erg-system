import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  assignEmployeeRoles,
  createEmployee,
  employeeManagementQueryKeys,
  getEmployee,
  listEmployeeSecurityFeed,
  listEmployees,
  purgeEmployee,
  resetEmployeeCredential,
  revokeEmployeeSession,
  unlockEmployeeLogin,
  updateEmployee,
  updateEmployeeStatus,
} from "@/features/employee-management/api/employee-management-api";
import type { CreateEmployeeRequest, EmployeeListFilters, EmployeeStatusInput, SecurityFeedFilters, UpdateEmployeeRequest } from "@/features/employee-management/types/employee-management";
import { listAssignableRoles, rbacQueryKeys } from "@/features/rbac/api/rbac-api";
import { teachingKeys } from "@/features/timekeeping/api/timekeeping-teaching-api";
import { listRoles } from "@/features/access-management/api/access-management-api";
import {
  getSchoolDirectory,
  getSchoolOperations,
  schoolManagementQueryKeys,
} from "@/features/lcms/school-management/api/school-management-api";
import { isWorkingSchool } from "@/features/lcms/school-management/types/school-management-types";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { getCurrentAccountId } from "@/platform/auth/api/auth-storage";
import { useMyAccess } from "@/platform/auth/access/my-access";

export function useEmployees(tenantId: string, filters: EmployeeListFilters, enabled = true) {
  return useQuery({ enabled, queryKey: employeeManagementQueryKeys.list(tenantId, filters), queryFn: ({ signal }) => listEmployees(filters, signal), staleTime: QUERY_POLICIES.transactional.staleTime, placeholderData: keepPreviousData });
}

export function useEmployeeDetail(tenantId: string, userId?: string) {
  return useQuery({ queryKey: employeeManagementQueryKeys.detail(tenantId, userId ?? ""), queryFn: ({ signal }) => getEmployee(userId ?? "", signal), enabled: Boolean(userId),
    // Reopening the drawer must show a lock set since the last look; the cached copy shows meanwhile.
    staleTime: 0,
    // Ask the server again when a login lock expires; hiding it by the PC clock could hide a lock that is still active.
    refetchInterval: ({ state }) => {
      // After a failed refetch, data still holds the old lock: stop instead of asking every 10 s.
      const until = state.status === "error" ? null : state.data?.loginLockedUntil;
      return until ? Math.max(Date.parse(until) - Date.now() + 1_000, 10_000) : false;
    },
    refetchIntervalInBackground: true,
  });
}

export function useEmployeeSecurityEvents(tenantId: string, userId?: string, page = 1, limit = 20) {
  const filters = { userId, page, limit };
  return useQuery({
    queryKey: employeeManagementQueryKeys.securityFeed(tenantId, filters),
    queryFn: ({ signal }) => listEmployeeSecurityFeed(filters, signal),
    enabled: Boolean(userId),
    staleTime: QUERY_POLICIES.realtime.staleTime,
  });
}

export function useEmployeeSecurityFeed(tenantId: string, filters: SecurityFeedFilters) {
  return useQuery({
    queryKey: employeeManagementQueryKeys.securityFeed(tenantId, filters),
    queryFn: ({ signal }) => listEmployeeSecurityFeed(filters, signal),
    staleTime: QUERY_POLICIES.realtime.staleTime,
    refetchInterval: 30_000,
  });
}

export function useEmployeeRoleOptions(tenantId: string) {
  const allowed = useMyAccess().mayRead("rbac.role.read");
  return useQuery({
    enabled: allowed,
    queryKey: [...employeeManagementQueryKeys.root(tenantId), "role-options"],
    queryFn: ({ signal }) => listRoles(signal),
    staleTime: QUERY_POLICIES.reference.staleTime,
  });
}

/** Roles the signed-in person may grant (backend decides; the wizard and the quick-assign dialog list only these). Only account managers may ask. */
export function useAssignableRoles() {
  const allowed = useMyAccess().canButton("admin.employees", "manage");
  return useQuery({ enabled: allowed, queryKey: rbacQueryKeys.assignableRoles, queryFn: ({ signal }) => listAssignableRoles(signal), staleTime: QUERY_POLICIES.reference.staleTime });
}

export function useEmployeeSchoolOptions(selectedSchoolId?: string) {
  const tenantId = getDefaultTenantId();
  const accountId = getCurrentAccountId("lcms");

  const directoryQuery = useQuery({
    queryKey: schoolManagementQueryKeys.directory(tenantId, accountId),
    queryFn: ({ signal }) => getSchoolDirectory("", signal),
    staleTime: QUERY_POLICIES.transactional.staleTime,
    gcTime: QUERY_POLICIES.transactional.gcTime,
  });

  const operationsQuery = useQuery({
    queryKey: schoolManagementQueryKeys.operations(tenantId, accountId, selectedSchoolId ?? ""),
    queryFn: ({ signal }) => getSchoolOperations(selectedSchoolId!, signal),
    enabled: Boolean(selectedSchoolId),
    staleTime: QUERY_POLICIES.transactional.staleTime,
    gcTime: QUERY_POLICIES.transactional.gcTime,
  });

  return {
    schools: (directoryQuery.data?.items ?? []).filter(isWorkingSchool),
    classes: operationsQuery.data?.classes ?? [],
    isPending: directoryQuery.isPending,
  };
}

export function useEmployeeCommands(tenantId: string) {
  const queryClient = useQueryClient();
  return {
    create: useMutation({ mutationFn: (payload: CreateEmployeeRequest) => createEmployee(payload), onSuccess: () => invalidateEmployeeQueries(queryClient, employeeMutationInvalidationKeys.create(tenantId)) }),
    update: useMutation({ mutationFn: ({ userId, payload }: { userId: string; payload: UpdateEmployeeRequest }) => updateEmployee(userId, payload), // The teacher type filters the teaching periods too.
      onSuccess: (_result, { userId }) => invalidateEmployeeQueries(queryClient, [...employeeMutationInvalidationKeys.account(tenantId, userId), teachingKeys.root]) }),
    status: useMutation({ mutationFn: ({ userId, status }: { userId: string; status: EmployeeStatusInput }) => updateEmployeeStatus(userId, status), onSuccess: (_result, { userId }) => invalidateEmployeeQueries(queryClient, employeeMutationInvalidationKeys.account(tenantId, userId)) }),
    roles: useMutation({ mutationFn: ({ userId, roles }: { userId: string; roles: string[] }) => assignEmployeeRoles(userId, roles), onSuccess: (_result, { userId }) => invalidateEmployeeQueries(queryClient, employeeMutationInvalidationKeys.account(tenantId, userId)) }),
    resetCredential: useMutation({ mutationFn: ({ userId, delivery }: { userId: string; delivery: "EMAIL_INVITE" | "ONE_TIME_PASSWORD" }) => resetEmployeeCredential(userId, delivery), onSuccess: (_result, { userId }) => invalidateEmployeeQueries(queryClient, employeeMutationInvalidationKeys.account(tenantId, userId)) }),
    revokeSession: useMutation({ mutationFn: ({ userId, sessionId }: { userId: string; sessionId: string }) => revokeEmployeeSession(userId, sessionId), onSuccess: (_result, { userId }) => invalidateEmployeeQueries(queryClient, employeeMutationInvalidationKeys.revokeSession(tenantId, userId)) }),
    unlockLogin: useMutation({ mutationFn: ({ userId }: { userId: string }) => unlockEmployeeLogin(userId), onSuccess: async (employee, { userId }) => {
      const detailKey = employeeManagementQueryKeys.detail(tenantId, userId);
      // A detail request already on its way could still carry the old lock.
      await queryClient.cancelQueries({ queryKey: detailKey });
      queryClient.setQueryData(detailKey, employee);
      return invalidateEmployeeQueries(queryClient, employeeMutationInvalidationKeys.unlockLogin(tenantId));
    } }),
    purge: useMutation({ mutationFn: ({ userId }: { userId: string }) => purgeEmployee(userId), onSuccess: (_result, { userId }) => invalidateEmployeeQueries(queryClient, employeeMutationInvalidationKeys.account(tenantId, userId)) }),
  };
}

export const employeeMutationInvalidationKeys = {
  create: (tenantId: string) => [employeeManagementQueryKeys.lists(tenantId)] as const,
  account: (tenantId: string, userId: string) => [
    employeeManagementQueryKeys.lists(tenantId),
    employeeManagementQueryKeys.detail(tenantId, userId),
  ] as const,
  unlockLogin: (tenantId: string) => [employeeManagementQueryKeys.securityFeeds(tenantId)] as const,
  revokeSession: (tenantId: string, userId: string) => [
    employeeManagementQueryKeys.sessions(tenantId, userId),
    employeeManagementQueryKeys.detail(tenantId, userId),
  ] as const,
};

function invalidateEmployeeQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  keys: readonly (readonly unknown[])[],
) {
  return Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
}
