import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { decidePendingSchoolStudent, schoolManagementQueryKeys } from "@/features/lcms/school-management/api/school-management-api";
import { useSchoolActions } from "@/features/lcms/school-management/hooks/use-school-actions";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { getCurrentAccountId } from "@/platform/auth/api/auth-storage";

/** Approve (the student can log in) or reject (archived) a student a teacher added. */
export function PendingStudentActions({ schoolId, studentId }: { schoolId: string; studentId: string }) {
  const { canManageStudents } = useSchoolActions();
  const queryClient = useQueryClient();
  const decide = useMutation({
    mutationFn: (approve: boolean) => decidePendingSchoolStudent(schoolId, studentId, approve),
    onSuccess: async (_, approve) => {
      toast.success(approve ? "Đã duyệt học sinh. Học sinh đăng nhập được rồi." : "Đã từ chối học sinh.");
      await queryClient.invalidateQueries({ queryKey: schoolManagementQueryKeys.root(getDefaultTenantId(), getCurrentAccountId("lcms")) });
    },
  });

  if (!canManageStudents) return null;
  return (
    <Stack direction="row" spacing={0.5} sx={{ mt: 0.75 }} onClick={(event) => event.stopPropagation()}>
      <Button size="small" variant="outlined" disabled={decide.isPending} onClick={() => decide.mutate(true)}>
        Duyệt
      </Button>
      <Button size="small" variant="text" color="error" disabled={decide.isPending} onClick={() => decide.mutate(false)}>
        Từ chối
      </Button>
    </Stack>
  );
}
