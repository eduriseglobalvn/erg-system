import { keepPreviousData, useQueries, useQuery, type QueryClient } from "@tanstack/react-query";

import { iamApi, iamKeys } from "@/features/iam/api/iam-api";
import type { ActionRef, ExplainInput, GrantFilters, MemberFilters, ScopeType } from "@/features/iam/types/iam-types";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { getCurrentAccountId } from "@/platform/auth/api/auth-storage";

const reference = { staleTime: QUERY_POLICIES.reference.staleTime, gcTime: QUERY_POLICIES.reference.gcTime };
const live = { staleTime: QUERY_POLICIES.realtime.staleTime, gcTime: QUERY_POLICIES.transactional.gcTime };

export const iamRootKey = () => iamKeys.root(getDefaultTenantId(), getCurrentAccountId("lcms"));
export const invalidateIam = (client: QueryClient) => client.invalidateQueries({ queryKey: iamRootKey() });

export const useAccessCatalog = () => useQuery({ queryKey: [...iamRootKey(), "catalog"], queryFn: ({ signal }) => iamApi.catalog(signal), ...reference });
export const useAccessOverview = () => useQuery({ queryKey: [...iamRootKey(), "overview"], queryFn: ({ signal }) => iamApi.overview(signal), ...live });
export const useAccessScreens = () => useQuery({ queryKey: [...iamRootKey(), "screens"], queryFn: ({ signal }) => iamApi.screens(signal), ...reference });
export const useRoles = () => useQuery({ queryKey: [...iamRootKey(), "roles"], queryFn: ({ signal }) => iamApi.roles(signal), ...live });
export const useGroups = () => useQuery({ queryKey: [...iamRootKey(), "groups"], queryFn: ({ signal }) => iamApi.groups(signal), ...live });

export function useRole(roleId?: string) {
  return useQuery({ queryKey: [...iamRootKey(), "role", roleId ?? ""], queryFn: ({ signal }) => iamApi.role(roleId ?? "", signal), enabled: Boolean(roleId), ...live });
}

/** What saving `actions` would change. A read in spite of its POST; `actions` is sorted so the same draft hits the same cache entry. */
export function useRolePreview(roleId: string, actions: ActionRef[], enabled: boolean) {
  return useQuery({
    queryKey: [...iamRootKey(), "role-preview", roleId, actions],
    queryFn: ({ signal }) => iamApi.previewRole(roleId, actions, signal),
    enabled,
    placeholderData: keepPreviousData,
    retry: false,
    ...live,
  });
}

export function useMembers(filters: MemberFilters, enabled = true) {
  return useQuery({ queryKey: [...iamRootKey(), "members", filters], queryFn: ({ signal }) => iamApi.members(filters, signal), enabled, placeholderData: keepPreviousData, ...live });
}

export function useMember(userId?: string) {
  return useQuery({ queryKey: [...iamRootKey(), "member", userId ?? ""], queryFn: ({ signal }) => iamApi.member(userId ?? "", signal), enabled: Boolean(userId), ...live });
}

export function useGrants(filters: GrantFilters, enabled = true) {
  return useQuery({ queryKey: [...iamRootKey(), "grants", filters], queryFn: ({ signal }) => iamApi.grants(filters, signal), enabled, ...live });
}

export function useGroup(groupId?: string) {
  return useQuery({ queryKey: [...iamRootKey(), "group", groupId ?? ""], queryFn: ({ signal }) => iamApi.group(groupId ?? "", signal), enabled: Boolean(groupId), ...live });
}

export function useScopeChildren(type: ScopeType, parentId: string | undefined, enabled: boolean) {
  return useQuery({ queryKey: [...iamRootKey(), "scopes", type, parentId ?? "", ""], queryFn: ({ signal }) => iamApi.scopes({ parentId, type }, signal), enabled, ...reference });
}

/** One search over several scope types (the API takes one type per call); results keep the order of `types`. */
export function useScopeSearch(types: ScopeType[], query: string, enabled: boolean) {
  return useQueries({
    queries: types.map((type) => ({
      queryKey: [...iamRootKey(), "scopes", type, "", query],
      queryFn: ({ signal }: { signal: AbortSignal }) => iamApi.scopes({ query, type }, signal),
      enabled,
      ...reference,
    })),
    combine: (results) => ({
      data: results.flatMap((result) => result.data ?? []),
      isError: results.some((result) => result.isError),
      isFetching: results.some((result) => result.isFetching),
    }),
  });
}

export function useExplain(input?: ExplainInput) {
  return useQuery({
    queryKey: [...iamRootKey(), "explain", input ?? null],
    queryFn: ({ signal }) => iamApi.explain(input!, signal),
    enabled: Boolean(input),
    ...live,
  });
}
