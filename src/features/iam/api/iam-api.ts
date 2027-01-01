import { apiRequest, type ApiRequestOptions } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import { isObject, validateResponse } from "@/lib/validate-response";
import type {
  AccessCatalog, AccessOverview, AccessScreen, ActionRef, CreateGrantInput, CreateRoleInput, ExplainInput, ExplainResult, Grant, GrantFilters,
  GroupDetail, GroupInput, GroupSummary, Member, MemberDetail, MemberFilters, Page, RoleDetail, RolePreview, RoleSummary, ScopeFilters, ScopeOption, UpdateRoleInput,
} from "@/features/iam/types/iam-types";

const iam = API_ENDPOINTS.iam;

/** Everything under one root per tenant and account: a write can change any of these screens, so it invalidates the root. */
export const iamKeys = {
  root: (tenantId: string, accountId: string) => ["iam", tenantId, accountId] as const,
};

type QueryValue = string | number | boolean | undefined;

export function withQuery(path: string, params: Record<string, QueryValue>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

const request = <T>(path: string, init: ApiRequestOptions = {}) => apiRequest<T>(path, { portal: "lcms", ...init });
const read = <T>(path: string, signal?: AbortSignal) => request<T>(path, signal ? { signal } : {});
const send = <T>(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown) =>
  request<T>(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });

const isList = (value: unknown): value is unknown[] => Array.isArray(value);
const hasList = (key: string) => (value: unknown): value is object => isObject(value) && Array.isArray(value[key]);
const list = async <T>(path: string, name: string, signal?: AbortSignal) => validateResponse(await read<T[]>(path, signal), isList, name) as T[];
const page = async <T>(path: string, name: string, signal?: AbortSignal) => validateResponse(await read<Page<T>>(path, signal), hasList("items"), name) as Page<T>;
const objectWith = async <T>(path: string, key: string, name: string, signal?: AbortSignal) => validateResponse(await read<T>(path, signal), hasList(key), name) as T;

export const iamApi = {
  catalog: (signal?: AbortSignal) => objectWith<AccessCatalog>(iam.catalog, "products", "iam.catalog", signal),
  overview: (signal?: AbortSignal) => objectWith<AccessOverview>(iam.overview, "holders", "iam.overview", signal),
  screens: (signal?: AbortSignal) => list<AccessScreen>(iam.screens, "iam.screens", signal),
  scopes: (filters: ScopeFilters, signal?: AbortSignal) => list<ScopeOption>(withQuery(iam.scopes, filters), "iam.scopes", signal),
  explain: (input: ExplainInput, signal?: AbortSignal) => objectWith<ExplainResult>(withQuery(iam.explain, input), "reasons", "iam.explain", signal),

  roles: (signal?: AbortSignal) => list<RoleSummary>(iam.roles, "iam.roles", signal),
  role: (roleId: string, signal?: AbortSignal) => objectWith<RoleDetail>(iam.role(roleId), "products", "iam.role", signal),
  previewRole: (roleId: string, actions: ActionRef[], signal?: AbortSignal) =>
    request<RolePreview>(iam.rolePreview(roleId), { method: "POST", body: JSON.stringify({ actions }), ...(signal ? { signal } : {}) }),
  createRole: (input: CreateRoleInput) => send<RoleDetail>("POST", iam.roles, input),
  updateRole: (roleId: string, input: UpdateRoleInput) => send<RoleDetail>("PUT", iam.role(roleId), input),
  restoreRole: (roleId: string) => send<RoleDetail>("POST", iam.roleRestoreDefault(roleId)),
  deleteRole: (roleId: string) => send<void>("DELETE", iam.role(roleId)),

  members: (filters: MemberFilters, signal?: AbortSignal) => page<Member>(withQuery(iam.members, filters), "iam.members", signal),
  member: (userId: string, signal?: AbortSignal) => objectWith<MemberDetail>(iam.member(userId), "grants", "iam.member", signal),
  grants: (filters: GrantFilters, signal?: AbortSignal) => page<Grant>(withQuery(iam.grants, filters), "iam.grants", signal),
  createGrant: (input: CreateGrantInput) => send<Grant>("POST", iam.grants, input),
  extendGrant: (grantId: string, expiresAt: string | null) => send<Grant>("PATCH", iam.grant(grantId), { expiresAt }),
  revokeGrant: (grantId: string, reason?: string) => send<void>("DELETE", withQuery(iam.grant(grantId), { reason: reason?.trim() })),

  groups: (signal?: AbortSignal) => list<GroupSummary>(iam.groups, "iam.groups", signal),
  group: (groupId: string, signal?: AbortSignal) => objectWith<GroupDetail>(iam.group(groupId), "members", "iam.group", signal),
  createGroup: (input: GroupInput) => send<{ id: string }>("POST", iam.groups, input),
  updateGroup: (groupId: string, input: GroupInput) => send<unknown>("PUT", iam.group(groupId), input),
  deleteGroup: (groupId: string) => send<void>("DELETE", iam.group(groupId)),
  addGroupMembers: (groupId: string, userIds: string[]) => send<unknown>("POST", iam.groupMembers(groupId), { userIds }),
  removeGroupMember: (groupId: string, userId: string) => send<void>("DELETE", iam.groupMember(groupId, userId)),
};
