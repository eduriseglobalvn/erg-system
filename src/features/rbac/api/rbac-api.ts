import { getBackOfficePortal } from "@/lib/api-client";
import { createApiClient } from "@/lib/api/create-api-client";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";

const client = () => createApiClient({ portal: getBackOfficePortal(), auth: "required" });

/** `GET /api/v1/rbac/assignable-roles`: roles the caller may grant. `code` is the role name the user API takes. */
export type AssignableRole = { id: string; label: string; code?: string; exclusive?: boolean };

export const rbacQueryKeys = {
  assignableRoles: ["rbac", "assignable-roles"] as const,
};

export function listAssignableRoles(signal?: AbortSignal) {
  return client().request<AssignableRole[]>(API_ENDPOINTS.rbac.assignableRoles, signal ? { signal } : undefined);
}
