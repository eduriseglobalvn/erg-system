import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { useEmployees } from "@/features/employee-management/hooks/use-employee-management";
import {
  getSchoolDirectory,
  getSchoolOverviews,
  schoolManagementQueryKeys,
} from "@/features/lcms/school-management/api/school-management-api";
import { isWorkingSchool } from "@/features/lcms/school-management/types/school-management-types";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { getCurrentAccountId } from "@/platform/auth/api/auth-storage";
import { adminPath } from "@/platform/workspaces/workspace-paths";

import { buildAdminHomeSummary } from "./admin-home-model";

export function useAdminHomeData(tenantId: string) {
  const { canOpen } = useMyAccess();
  const graphTenantId = getDefaultTenantId();
  const accountId = getCurrentAccountId("lcms");
  const directoryQuery = useQuery({
    queryKey: schoolManagementQueryKeys.directory(graphTenantId, accountId),
    queryFn: ({ signal }) => getSchoolDirectory("", signal),
    staleTime: QUERY_POLICIES.transactional.staleTime,
    gcTime: QUERY_POLICIES.transactional.gcTime,
  });
  const directory = useMemo(() => (directoryQuery.data?.items ?? []).filter(isWorkingSchool), [directoryQuery.data]);

  const overviewQuery = useQuery({
    queryKey: schoolManagementQueryKeys.overviews(graphTenantId, accountId),
    queryFn: ({ signal }) => getSchoolOverviews(signal),
    staleTime: QUERY_POLICIES.realtime.staleTime,
    gcTime: QUERY_POLICIES.realtime.gcTime,
  });
  const staffQuery = useEmployees(tenantId, { limit: 100, page: 1 }, canOpen(adminPath("/employees")));

  const summary = useMemo(() => {
    const staff = staffQuery.data ? { users: staffQuery.data.users, total: staffQuery.data.meta.total } : null;
    return buildAdminHomeSummary(directory, overviewQuery.data ?? [], staff);
  }, [directory, overviewQuery.data, staffQuery.data]);

  return {
    summary,
    loading: directoryQuery.isPending,
    detailsLoading: overviewQuery.isPending,
    failed: directoryQuery.isError,
    refetch: () => void directoryQuery.refetch(),
    updatedAt: directoryQuery.dataUpdatedAt,
  };
}
