import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { NoteBox } from "@/features/iam/components/shared/access-parts";
import { iamErrorText } from "@/features/iam/lib/iam-errors";
import { enterAccount } from "@/platform/auth/api/entered-account-session";

/** "Vào hộ tài khoản": the administrator states why, then this tab becomes that account until they leave. */
export function EnterAccountDialog({ name, onClose, userId }: { name: string; onClose: () => void; userId: string }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const enter = () => {
    setBusy(true);
    setError(null);
    enterAccount(userId, name, reason.trim()).catch((failure: unknown) => { setError(failure); setBusy(false); });
  };
  return (
    <ErgDialog
      actions={
        <>
          <ErgButton disabled={busy} onClick={onClose} variant="text">Huỷ</ErgButton>
          <ErgButton disabled={!reason.trim()} loading={busy} onClick={enter}>Vào hộ</ErgButton>
        </>
      }
      maxWidth="xs"
      onClose={busy ? undefined : onClose}
      open
      title={`Vào hộ tài khoản ${name}`}
    >
      <Typography sx={{ mb: 2 }} variant="body2">
        Tab này sẽ thấy và làm được đúng như {name}. Mọi thao tác được ghi nhật ký kèm tên bạn. Không đổi được mật khẩu hay email khôi phục của người này. Bấm «Thoát» ở dải báo phía trên để trở lại tài khoản của bạn.
      </Typography>
      <ErgTextField autoFocus compact label="Lý do" multiline onChange={(event) => setReason(event.target.value)} placeholder="Ví dụ: kiểm tra lỗi giáo viên báo ở sổ điểm" required slotProps={{ htmlInput: { maxLength: 500 } }} value={reason} />
      {error ? <NoteBox tone="error">{iamErrorText(error)}</NoteBox> : null}
    </ErgDialog>
  );
}
