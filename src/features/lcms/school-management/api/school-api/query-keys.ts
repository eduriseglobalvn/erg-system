export const schoolManagementQueryKeys = {
  /** Every account's school data. */
  all: ["lcms", "school-management"] as const,
  root: (tenantId: string, accountId: string) =>
    [...schoolManagementQueryKeys.all, tenantId, accountId] as const,
  directory: (tenantId: string, accountId: string, search = "") =>
    [...schoolManagementQueryKeys.root(tenantId, accountId), "directory", search] as const,
  overviews: (tenantId: string, accountId: string) =>
    [...schoolManagementQueryKeys.root(tenantId, accountId), "overviews"] as const,
  operations: (tenantId: string, accountId: string, schoolId: string) =>
    [...schoolManagementQueryKeys.root(tenantId, accountId), "operations", schoolId] as const,
  classTeachers: (tenantId: string, accountId: string, schoolId: string) =>
    [...schoolManagementQueryKeys.root(tenantId, accountId), "class-teachers", schoolId] as const,
  students: (tenantId: string, accountId: string, schoolId: string) =>
    [...schoolManagementQueryKeys.root(tenantId, accountId), "students", schoolId] as const,
};
