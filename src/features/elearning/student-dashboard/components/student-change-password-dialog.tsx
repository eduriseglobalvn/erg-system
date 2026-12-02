import VisibilityOffRoundedIcon from "@mui/icons-material/VisibilityOffRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { ErgButton, ErgDialog, ErgTextField } from "@/components/erg-mui";
import { changeMyPassword } from "@/platform/auth/api/account-security-api";

/** Student rule (BE UserPasswordUseCase): 6-128 characters, no composition rule. */
export function studentPasswordError(current: string, next: string, confirm: string) {
  if (!current) return "Em nhập mật khẩu hiện tại.";
  if (next.trim().length === 0 || next.length < 6) return "Mật khẩu mới cần có ít nhất 6 ký tự.";
  if (next.length > 128) return "Mật khẩu mới dài quá 128 ký tự.";
  if (next !== confirm) return "Hai lần nhập mật khẩu mới chưa giống nhau.";
  return "";
}

function friendlyError(caught: unknown) {
  const message = caught instanceof Error ? caught.message : "";
  if (/invalid old password/i.test(message)) return "Mật khẩu hiện tại chưa đúng.";
  return "Chưa đổi được mật khẩu. Em thử lại sau ít phút.";
}

export function StudentChangePasswordDialog({ open, onClose, portal = "elearning" }: { open: boolean; onClose: () => void; /** Where this session's token lives: the staff portal for a learner who signed in there. */ portal?: "lms" | "lcms" | "elearning" }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function close() {
    if (busy) return;
    setCurrent("");
    setNext("");
    setConfirm("");
    setShow(false);
    setError("");
    onClose();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const invalid = studentPasswordError(current, next, confirm);
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy(true);
    setError("");
    try {
      // The server keeps this device's session and signs out the others.
      await changeMyPassword({ currentPassword: current, newPassword: next }, portal);
      toast.success("Đã đổi mật khẩu. Lần sau em đăng nhập bằng mật khẩu mới.");
      setBusy(false);
      setCurrent("");
      setNext("");
      setConfirm("");
      setShow(false);
      onClose();
    } catch (caught) {
      setError(friendlyError(caught));
      setBusy(false);
    }
  }

  const type = show ? "text" : "password";
  const toggle = {
    input: {
      endAdornment: (
        <InputAdornment position="end">
          <IconButton aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"} edge="end" onClick={() => setShow((shown) => !shown)} size="small">
            {show ? <VisibilityOffRoundedIcon fontSize="small" /> : <VisibilityRoundedIcon fontSize="small" />}
          </IconButton>
        </InputAdornment>
      ),
    },
  };

  return (
    <ErgDialog
      actions={(
        <>
          <Button variant="text" onClick={close} disabled={busy}>Hủy</Button>
          <ErgButton form="student-change-password" loading={busy} type="submit">Đổi mật khẩu</ErgButton>
        </>
      )}
      description="Mật khẩu mới cần ít nhất 6 ký tự. Quên mật khẩu thì báo giáo viên để được cấp lại."
      maxWidth="xs"
      onClose={close}
      open={open}
      title="Đổi mật khẩu"
    >
      <Stack component="form" id="student-change-password" noValidate onSubmit={submit} spacing={2}>
        {error ? <Alert severity="error" role="alert">{error}</Alert> : null}
        <ErgTextField autoComplete="current-password" autoFocus label="Mật khẩu hiện tại" onChange={(e) => setCurrent(e.target.value)} slotProps={toggle} type={type} value={current} />
        {/* One eye button (on the first field) shows or hides all three. */}
        <ErgTextField autoComplete="new-password" label="Mật khẩu mới" onChange={(e) => setNext(e.target.value)} type={type} value={next} />
        <ErgTextField autoComplete="new-password" label="Nhập lại mật khẩu mới" onChange={(e) => setConfirm(e.target.value)} type={type} value={confirm} />
      </Stack>
    </ErgDialog>
  );
}
