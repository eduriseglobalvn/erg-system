import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { getSchoolDirectory, getSchoolOverviews, schoolManagementQueryKeys } from "@/features/lcms/school-management/api/school-management-api";
import { isWorkingSchool } from "@/features/lcms/school-management/types/school-management-types";
import { lmsAssignmentReadQueryKeys, useLmsStudentGroupsQuery } from "@/features/lms/api/lms-assignment-command-query";
import { loadLmsTeacherHomeworkWorkspace } from "@/features/lms/api/lms-teacher-homework-api";
import { loadLmsDashboardBootstrap } from "@/features/lms/infrastructure/lms-dashboard-api";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { queryKeys } from "@/lib/query-keys";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { getCurrentAccountId } from "@/platform/auth/api/auth-storage";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";

import type { AudienceScope } from "../model/audience-draft";
import type { ComposePortalKind } from "../model/campaign-paths";

export type AudienceOption = { id: string; label: string };

export type AudienceDirectory = {
  schools: AudienceOption[];
  /** Grade CODES ("7"), the value the backend matches on academic_classes.grade. */
  grades: AudienceOption[];
  classes: AudienceOption[];
  groups: AudienceOption[];
  loading: boolean;
  error: unknown;
};

const NO_SCHOOLS: never[] = [];

const byLabel = (a: AudienceOption, b: AudienceOption) => a.label.localeCompare(b.label, "vi", { numeric: true });

/** Admin: every school / grade / class in the tenant. */
function useAdminDirectory(scope: AudienceScope, enabled: boolean) {
  const tenantId = getDefaultTenantId();
  const accountId = getCurrentAccountId("lcms");
  const needsDirectory = enabled && ["SCHOOL", "GRADE", "CLASS"].includes(scope);
  const directory = useQuery({
    queryKey: schoolManagementQueryKeys.directory(tenantId, accountId),
    queryFn: ({ signal }) => getSchoolDirectory("", signal),
    enabled: needsDirectory,
    staleTime: QUERY_POLICIES.transactional.staleTime,
    gcTime: QUERY_POLICIES.transactional.gcTime,
  });
  const directoryItems = useMemo(() => (needsDirectory ? directory.data?.items.filter(isWorkingSchool) : undefined) ?? NO_SCHOOLS, [directory.data, needsDirectory]);
  const overviews = useQuery({
    queryKey: schoolManagementQueryKeys.overviews(tenantId, accountId),
    queryFn: ({ signal }) => getSchoolOverviews(signal),
    enabled: enabled && (scope === "GRADE" || scope === "CLASS"),
    staleTime: QUERY_POLICIES.realtime.staleTime,
    gcTime: QUERY_POLICIES.realtime.gcTime,
  });
  const lists = useMemo(() => {
    const names = new Map(directoryItems.map((s) => [s.id, s.name]));
    const working = overviews.data?.filter((s) => names.has(s.id)) ?? [];
    const codes = new Set(working.flatMap((s) => [...s.grades, ...s.classes.map((c) => c.grade)]).filter(Boolean));
    return {
      schools: directoryItems.map((s) => ({ id: s.id, label: s.name || s.id })).sort(byLabel),
      grades: [...codes].map((code) => ({ id: code, label: `Khối ${code}` })).sort(byLabel),
      classes: distinctOptions(working.flatMap((s) => s.classes.map((c) => ({ id: c.id, label: `${c.name} · ${names.get(s.id) ?? ""}` })))).sort(byLabel),
    };
  }, [overviews.data, directoryItems]);
  return { ...lists, loading: directory.isFetching || overviews.isLoading, error: directory.error ?? overviews.error };
}

/** One option per id; options sharing a label (two schools with the same name) get the id tail so they can be told apart (BUG-B-017). */
export function distinctOptions<T extends { id: string; label: string }>(options: T[]): T[] {
  const unique = [...new Map(options.map((o) => [o.id, o])).values()];
  const count = new Map<string, number>();
  for (const o of unique) count.set(o.label, (count.get(o.label) ?? 0) + 1);
  return unique.map((o) => ((count.get(o.label) ?? 0) > 1 ? { ...o, label: `${o.label} · mã …${o.id.slice(-4)}` } : o));
}

/** Teacher: only the classes they teach (the backend's own list, 403 otherwise). */
function useTeacherClasses(enabled: boolean) {
  const { account, session } = useAuthSession("lms");
  // BFF sessions on prod carry no tenantId; fall back like the other teacher hooks.
  const tenantId = session?.tenantId?.trim() || getDefaultTenantId();
  const workspace = useQuery({
    queryKey: lmsAssignmentReadQueryKeys.homeworkWorkspace(tenantId, account?.id),
    queryFn: ({ signal }) => loadLmsTeacherHomeworkWorkspace({ page: 0, size: 50, status: "active", tenantId }, signal),
    enabled: enabled && Boolean(tenantId),
    staleTime: QUERY_POLICIES.offlineCore.staleTime,
    gcTime: QUERY_POLICIES.offlineCore.gcTime,
    refetchOnWindowFocus: false,
  });
  // The same bootstrap as the teacher shell's class switcher (shared cache); classOptions has no school name.
  const bootstrap = useQuery({
    queryKey: queryKeys.lmsTeacherShell.bootstrap(tenantId, account?.id),
    queryFn: ({ signal }) => loadLmsDashboardBootstrap(signal),
    enabled: enabled && Boolean(tenantId),
    staleTime: QUERY_POLICIES.reference.staleTime,
    gcTime: QUERY_POLICIES.reference.gcTime,
    refetchOnWindowFocus: false,
  });
  const classes = useMemo(() => {
    const options = workspace.data?.classOptions ?? [];
    const manySchools = new Set(options.map((c) => c.schoolId)).size > 1;
    const schoolOf = new Map((bootstrap.data?.classes ?? []).map((c) => [c.id, c.schoolName]));
    // Two schools can both have a "9A1": the school tells them apart.
    return distinctOptions(options.map((c) => ({ id: c.id, label: [c.name || c.id, manySchools ? schoolOf.get(c.id) : ""].filter(Boolean).join(" · ") }))).sort(byLabel);
  }, [bootstrap.data, workspace.data]);
  return { classes, loading: workspace.isFetching, error: workspace.error };
}

/** Options for the scope selectors; only the data the active scope needs is fetched. */
export function useAudienceDirectory(kind: ComposePortalKind, scope: AudienceScope): AudienceDirectory {
  const admin = kind === "admin";
  const adminData = useAdminDirectory(scope, admin);
  const teacher = useTeacherClasses(!admin && (scope === "CLASS" || scope === "GROUP"));
  const enabledGroups = scope === "GROUP";
  // Admin screens run on the lcms session; the LMS read model defaults to lms.
  const groupsQuery = useLmsStudentGroupsQuery(undefined, null, admin
    ? { accountId: getCurrentAccountId("lcms"), enabled: enabledGroups, portal: "lcms" }
    : { enabled: enabledGroups });
  const groups = useMemo(() => {
    const taught = admin ? null : new Set(teacher.classes.map((c) => c.id));
    return (groupsQuery.data?.groups ?? [])
      .filter((g) => !taught || (g.classId && taught.has(g.classId)))
      .map((g) => ({ id: g.id, label: g.name }))
      .sort(byLabel);
  }, [admin, groupsQuery.data, teacher.classes]);
  const base = admin ? adminData : { schools: [], grades: [], classes: teacher.classes, loading: teacher.loading, error: teacher.error };
  return {
    ...base,
    groups,
    loading: base.loading || (scope === "GROUP" && groupsQuery.isFetching),
    error: base.error ?? (scope === "GROUP" ? groupsQuery.error : null),
  };
}
