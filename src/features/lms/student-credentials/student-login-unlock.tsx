import LockOpenRoundedIcon from "@mui/icons-material/LockOpenRounded";
import Alert from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { formatTimeVi } from "@/domain/formatters/format-date";
import { getStudentLoginLock, unlockStudentLogin } from "@/features/lms/api/lms-student-credential-api";

type Props = { classId: string; portal: "lms" | "lcms"; studentId: string };

/** Shows the short lockout after a burst of wrong passwords (login spam) and lets the class teacher lift it early. */
export function StudentLoginUnlock({ classId, portal, studentId }: Props) {
  const queryClient = useQueryClient();
  const queryKey = ["lms", "student-login-lock", classId, studentId];
  const lock = useQuery({
    queryKey,
    queryFn: () => getStudentLoginLock({ classId, portal, studentId }),
    staleTime: 0,
  });
  const unlock = useMutation({
    mutationFn: () => unlockStudentLogin({ classId, portal, studentId }),
    onSuccess: (result) => {
      queryClient.setQueryData(queryKey, result);
      toast.success("Đã mở khóa. Học sinh đăng nhập lại được ngay bằng mật khẩu hiện tại.");
    },
    onError: () => toast.error("Chưa mở khóa được. Thầy cô thử lại sau ít phút."),
  });
  const lockedUntil = lock.data?.locked ? formatTimeVi(lock.data.lockedUntil) : "";

  return (
    <Stack spacing={1} sx={{ mt: 1.5 }}>
      {lock.data?.disabled ? (
        <Alert severity="warning">Tài khoản đang bị giáo viên khóa. Mở khóa để học sinh đăng nhập lại.</Alert>
      ) : null}
      {lock.data?.locked ? (
        <Alert severity="warning">
          {lockedUntil ? `Đang bị khóa đến ${lockedUntil}` : "Đang bị khóa"} do nhập sai mật khẩu nhiều lần.
        </Alert>
      ) : null}
      <ErgButton
        loading={unlock.isPending}
        onClick={() => unlock.mutate()}
        startIcon={<LockOpenRoundedIcon fontSize="small" />}
        sx={{ alignSelf: "flex-start" }}
        type="button"
        variant="outlined"
      >
        Mở khóa đăng nhập
      </ErgButton>
    </Stack>
  );
}
