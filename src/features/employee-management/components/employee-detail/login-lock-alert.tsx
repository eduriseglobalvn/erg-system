import LockOpenRoundedIcon from "@mui/icons-material/LockOpenRounded";
import Alert from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { formatTimeVi } from "@/domain/formatters/format-date";

export function LoginLockAlert({ lockedUntil, onUnlock, unlocking }: { lockedUntil: string; /** Absent: this person may not unlock. */ onUnlock?: () => void; unlocking: boolean }) {
  const time = formatTimeVi(lockedUntil);

  return (
    <Stack spacing={1} sx={{ mb: 2.5 }}>
      <Alert severity="warning">
        {time ? `Đang bị khoá đến ${time}` : "Đang bị khoá"} do nhập sai mật khẩu nhiều lần.
      </Alert>
      {onUnlock ? <ErgButton
        loading={unlocking}
        onClick={onUnlock}
        startIcon={<LockOpenRoundedIcon fontSize="small" />}
        sx={{ alignSelf: "flex-start" }}
        type="button"
        variant="outlined"
      >
        Mở khoá đăng nhập
      </ErgButton> : null}
    </Stack>
  );
}
