import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSchoolClassTeachers, schoolManagementQueryKeys, setSchoolTeacherClasses } from "@/features/lcms/school-management/api/school-management-api";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { getCurrentAccountId } from "@/platform/auth/api/auth-storage";

/** Teachers in charge of a school's classes ("Gán lớp phụ trách"); only class managers may read or change them. */
export function useSchoolClassTeachers(schoolId: string | undefined, enabled: boolean) {
  const queryClient = useQueryClient();
  const queryKey = schoolManagementQueryKeys.classTeachers(getDefaultTenantId(), getCurrentAccountId("lcms"), schoolId ?? "");
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => getSchoolClassTeachers(schoolId ?? "", signal),
    enabled: enabled && Boolean(schoolId),
    staleTime: QUERY_POLICIES.transactional.staleTime,
    gcTime: QUERY_POLICIES.transactional.gcTime,
  });
  const save = useMutation({
    mutationFn: ({ teacherUserId, classIds }: { teacherUserId: string; classIds: string[] }) =>
      setSchoolTeacherClasses(schoolId ?? "", teacherUserId, classIds),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
  return { query, save };
}
