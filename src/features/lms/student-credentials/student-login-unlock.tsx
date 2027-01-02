import LockOpenRoundedIcon from "@mui/icons-material/LockOpenRounded";
import Alert from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { formatTimeVi } from "@/domain/formatters/format-date";
import { getStudentLoginLock, unlockStudentLogin } from "@/features/lms/api/lms-student-credential-api";

type Props = { classId: string; portal: "lms" | "lcms"; studentId: string };

/** Only for a locked login (teacher lock, or the short one after wrong passwords): says why and lets the class teacher lift it. */
export function StudentLoginUnlock({ classId, portal, studentId }: Props) {
  const queryClient = useQueryClient();
  const queryKey = ["lms", "student-login-lock", classId, studentId];
  const lock = useQuery({
    queryKey,
    queryFn: () => getStudentLoginLock({ classId, portal, studentId }),
    staleTime: 0,
    // A lock can start while the drawer is open (wrong passwords).
    refetchInterval: 30_000,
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

  // Nothing to unlock once the server says so; a failed load keeps the button so a teacher is never stuck.
  if (lock.isPending || (!lock.isError && lock.data && !lock.data.locked && !lock.data.disabled)) return null;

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
