import { useQuery } from "@tanstack/react-query";

import { useCurriculumTreeQuery } from "@/features/lms/api/curriculum-tree-api";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import { apiRequest } from "@/lib/api-client";
import { QUERY_POLICIES } from "@/lib/query-policy";

type ClassSubjectAllocations = { allocations: { classId: string; subjectIds: string[]; levelIds?: Record<string, string> }[] };

export type ClassSubjectOption = { id: string; name: string };

/** The school's class-subject rows. No year sent: the server returns the class's rows whatever the year. */
function useClassAllocations(schoolId?: string | null, classId?: string | null) {
  const query = useQuery({
    enabled: Boolean(schoolId && classId),
    queryKey: ["lms", "class-subjects", schoolId ?? ""] as const,
    queryFn: ({ signal }) => apiRequest<ClassSubjectAllocations>(
      `${API_ENDPOINTS.curriculum.classSubjects}?${new URLSearchParams({ schoolId: schoolId! })}`, { signal }),
    staleTime: QUERY_POLICIES.reference.staleTime,
    gcTime: QUERY_POLICIES.reference.gcTime,
    meta: { silent: true },
  });
  return { isLoading: query.isLoading, rows: query.data?.allocations.filter((item) => item.classId === classId) ?? [] };
}

/**
 * Subjects the school assigned to this class (KCT ids and names). A class without assigned subjects may study any
 * (the server reads it the same way for assignments), so it gets every active subject instead of an empty list.
 */
export function useClassSubjectOptions(schoolId?: string | null, classId?: string | null) {
  const tree = useCurriculumTreeQuery();
  const allocations = useClassAllocations(schoolId, classId);
  const assigned = new Set(allocations.rows.flatMap((item) => item.subjectIds));
  const ids = assigned.size || allocations.isLoading ? assigned : (tree.data?.subjects ?? []).map((item) => item.subject.id);
  const options: ClassSubjectOption[] = [...ids].map((id) => ({
    id,
    name: tree.data?.subjects.find((item) => item.subject.id === id)?.subject.name ?? id,
  }));
  return { isLoading: allocations.isLoading || tree.isLoading, options };
}

/** KCT level ids the class studies its subjects at; empty when the school set none. */
export function useClassLevelIds(schoolId?: string | null, classId?: string | null) {
  return [...new Set(useClassAllocations(schoolId, classId).rows.flatMap((item) => Object.values(item.levelIds ?? {})))];
}
