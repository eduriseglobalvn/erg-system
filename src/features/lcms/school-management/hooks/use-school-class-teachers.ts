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
    // every school's copy: each one carries the tenant-wide teacher → schools list
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKey.slice(0, -1) }),
  });
  /** Takes the teacher off every class of that school. */
  const clear = useMutation({
    mutationFn: ({ schoolId: fromSchoolId, teacherUserId }: { schoolId: string; teacherUserId: string }) => setSchoolTeacherClasses(fromSchoolId, teacherUserId, []),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKey.slice(0, -1) }),
  });
  return { clear, query, save };
}
