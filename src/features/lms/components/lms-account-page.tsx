import { useEffect, useMemo, useState } from "react";
import HistoryIcon from "@mui/icons-material/History";
import LogoutIcon from "@mui/icons-material/Logout";
import LockIcon from "@mui/icons-material/Lock";
import Avatar from "@mui/material/Avatar";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ErgTextField } from "@/components/erg-mui";
import { NotificationStatus } from "@/features/lms/mobile/components/lms-pwa-setup-sheet";
import { usePwaNotifications } from "@/features/lms/mobile/hooks/use-pwa-notifications";
import { TeacherNotificationSettings } from "@/features/notifications/components/teacher-notification-settings";
import {
  changeMyPassword,
  requestRecoveryEmailChallenge,
  updateMyTeacherProfile,
  verifyRecoveryEmailChallenge,
  type RecoveryEmailChallenge,
} from "@/platform/auth/api/account-security-api";
import { saveCurrentAccount } from "@/platform/auth/api/auth-storage";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";
import { useMyAvatarUrl } from "@/platform/auth/hooks/use-my-avatar";
import { passwordPolicyError } from "@/platform/auth/password-policy";
import { evaluatePermission } from "@/platform/auth/permissions/permission-evaluator";
import { nameInitials } from "@/domain/formatters/format-initials";

type AccountDialog = "phone" | "recovery" | "password" | null;

const capabilities = [
  ["Lớp học", "lms.class.read"],
  ["Bài tập", "lms.assignment.read"],
  ["Bảng điểm", "lms.grade.read"],
  ["Điểm danh", "lms.attendance.read"],
  ["Tài nguyên", "lms.resource.read"],
  ["Báo cáo", "lms.report.read"],
] as const;

export function LmsAccountPage({ onLoginLogs, onSignedOut }: { onLoginLogs: () => void; onSignedOut: () => void }) {
  const auth = useAuthSession("lms");
  const [account, setAccount] = useState(auth.account);
  const avatarUrl = useMyAvatarUrl();
  const [dialog, setDialog] = useState<AccountDialog>(null);
  const [phone, setPhone] = useState(auth.account?.phone ?? "");
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [challenge, setChallenge] = useState<RecoveryEmailChallenge | null>(null);
  const [otp, setOtp] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const pushDevice = usePwaNotifications("lms");

  useEffect(() => {
    setAccount(auth.account);
    setPhone(auth.account?.phone ?? "");
  }, [
    auth.account,
    auth.account?.email,
    auth.account?.fullName,
    auth.account?.id,
    auth.account?.lifecycle?.recoveryEmailMasked,
    auth.account?.lifecycle?.recoveryEmailVerified,
    auth.account?.phone,
    auth.account?.status,
  ]);

  const effectiveCapabilities = useMemo(
    () => capabilities.filter(([, permission]) => evaluatePermission({
      permission,
      grantedPermissions: auth.session?.permissions,
      deniedPermissions: auth.session?.deniedPermissions,
    })),
    [auth.session?.deniedPermissions, auth.session?.permissions],
  );

  if (!account) return null;

  function closeDialog() {
    if (busy) return;
    setDialog(null);
    setError("");
    setChallenge(null);
    setOtp("");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không thể cập nhật tài khoản.");
    } finally {
      setBusy(false);
    }
  }

  function savePhone() {
    if (!account) return;
    if (!phone.trim()) {
      setError("Vui lòng nhập số điện thoại.");
      return;
    }
    void run(async () => {
      const updated = await updateMyTeacherProfile({ fullName: account.fullName, phone: phone.trim() });
      saveCurrentAccount(updated);
      setAccount(updated);
      setNotice("Đã cập nhật số điện thoại.");
      setDialog(null);
    });
  }

  function requestRecovery() {
    if (!account) return;
    const normalized = recoveryEmail.trim().toLowerCase();
    if (normalized === account.email.trim().toLowerCase()) {
      setError("Email khôi phục phải khác email đăng nhập.");
      return;
    }
    void run(async () => {
      setChallenge(await requestRecoveryEmailChallenge(normalized));
      setNotice("Mã xác minh đã được gửi.");
    });
  }

  function verifyRecovery() {
    if (!account || !challenge) return;
    const currentAccount = account;
    void run(async () => {
      const result = await verifyRecoveryEmailChallenge({ challengeId: challenge.challengeId, otp });
      if (result.lifecycle) {
        const updated = { ...currentAccount, lifecycle: result.lifecycle, isProfileCompleted: result.lifecycle.isProfileCompleted };
        saveCurrentAccount(updated);
        setAccount(updated);
      }
      setNotice("Email khôi phục đã được xác minh.");
      setDialog(null);
    });
  }

  function savePassword() {
    if (!account) return;
    const currentAccount = account;
    const policyError = passwordPolicyError(newPassword);
    if (policyError) {
      setError(policyError);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Xác nhận mật khẩu chưa khớp.");
      return;
    }
    void run(async () => {
      const result = await changeMyPassword({ currentPassword, newPassword });
      if (result.lifecycle) {
        const updated = { ...currentAccount, lifecycle: result.lifecycle, isProfileCompleted: result.lifecycle.isProfileCompleted };
        saveCurrentAccount(updated);
        setAccount(updated);
      }
      setNotice("Đã đổi mật khẩu. Các thiết bị khác sẽ bị đăng xuất.");
      setDialog(null);
    });
  }

  function signOut() {
    auth.actions.signOut();
    onSignedOut();
  }

  return (
    <Box component="section" sx={{ bgcolor: "background.default", minHeight: "100%", p: { xs: 2, md: 3 } }}>
      <Stack spacing={2.5} sx={{ mx: "auto", maxWidth: 1120 }}>
        {error && !dialog ? <Alert severity="error">{error}</Alert> : null}
        {notice ? <Alert severity="success" aria-live="polite">{notice}</Alert> : null}
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { xs: "flex-start", sm: "center" } }}>
            <Avatar src={avatarUrl} sx={{ bgcolor: "primary.main", height: 52, width: 52 }}>{initials(account.fullName)}</Avatar>
            <Box sx={{ flex: 1 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <Typography component="h1" sx={{ fontWeight: 600 }} variant="h6">{account.fullName}</Typography>
                <Chip color={account.status === "ACTIVE" ? "success" : "warning"} label={accountStatusLabel(account.status)} size="small" />
              </Stack>
              <Typography color="text.secondary" variant="body2">{account.email}</Typography>
            </Box>
            <Button startIcon={<HistoryIcon />} variant="outlined" onClick={onLoginLogs}>Lịch sử đăng nhập</Button>
            <Button color="error" startIcon={<LogoutIcon />} variant="outlined" onClick={signOut}>Đăng xuất</Button>
          </Stack>
        </Paper>

        <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1fr) minmax(320px, .7fr)" } }}>
          <Paper variant="outlined">
            <SectionTitle title="Thông tin tài khoản" description="Thông tin đăng nhập và cách khôi phục tài khoản của bạn." />
            <Stack divider={<Divider flexItem />}>
              <AccountRow label="Email đăng nhập" value={account.email} />
              <AccountRow
                label="Số điện thoại"
                value={account.phone || "Chưa cập nhật"}
                actionLabel="Cập nhật số điện thoại"
                onAction={() => { setPhone(account.phone ?? ""); setDialog("phone"); }}
              />
              <AccountRow
                label="Email khôi phục"
                value={account.lifecycle?.recoveryEmailMasked ?? "Chưa thiết lập"}
                detail={account.lifecycle?.recoveryEmailVerified ? "Đã xác minh" : "Chưa xác minh"}
                actionLabel="Cập nhật email khôi phục"
                onAction={() => setDialog("recovery")}
              />
            </Stack>
          </Paper>
          <Paper variant="outlined">
            <SectionTitle title="Bảo mật" description="Đổi mật khẩu và giữ tài khoản an toàn." />
            <Stack spacing={2} sx={{ p: 2.5 }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                <LockIcon color="primary" />
                <Box sx={{ flex: 1 }}>
                  <Typography sx={{ fontWeight: 600 }} variant="body2">Mật khẩu</Typography>
                  <Typography color="text.secondary" variant="caption">Đổi mật khẩu sẽ đăng xuất các thiết bị khác.</Typography>
                </Box>
              </Stack>
              <Button fullWidth variant="outlined" onClick={() => setDialog("password")}>Đổi mật khẩu</Button>
            </Stack>
          </Paper>
        </Box>

        <Paper variant="outlined">
          <SectionTitle title="Cài đặt thông báo" description="Chọn việc nào được gửi thông báo đẩy tới thiết bị của bạn." />
          <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
            <NotificationStatus notifications={pushDevice} />
            <Box sx={{ mt: 2 }}><TeacherNotificationSettings /></Box>
          </Box>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Typography component="h2" sx={{ fontWeight: 600 }} variant="subtitle1">Chức năng được phép sử dụng</Typography>
          <Typography color="text.secondary" variant="body2">Các chức năng tài khoản của bạn được phép dùng trong hệ thống.</Typography>
          <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1, mt: 2 }}>
            {effectiveCapabilities.length ? effectiveCapabilities.map(([label]) => <Chip color="info" key={label} label={label} variant="outlined" />) : (
              <Alert severity="warning">Tài khoản chưa được cấp chức năng nào. Vui lòng liên hệ quản trị viên.</Alert>
            )}
          </Stack>
        </Paper>
      </Stack>

      <Dialog fullWidth maxWidth="sm" open={Boolean(dialog)} onClose={closeDialog}>
        <DialogTitle>{dialogTitle(dialog)}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {error ? <Alert severity="error">{error}</Alert> : null}
            {dialog === "phone" ? <ErgTextField autoFocus label="Số điện thoại" value={phone} onChange={(event) => setPhone(event.target.value)} /> : null}
            {dialog === "recovery" ? (
              <>
                <ErgTextField autoFocus label="Email khôi phục" type="email" value={recoveryEmail} onChange={(event) => setRecoveryEmail(event.target.value)} />
                {challenge ? <ErgTextField label="Mã xác minh" value={otp} onChange={(event) => setOtp(event.target.value)} /> : null}
              </>
            ) : null}
            {dialog === "password" ? (
              <>
                <ErgTextField autoFocus label="Mật khẩu hiện tại" type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
                <ErgTextField label="Mật khẩu mới" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
                <ErgTextField label="Xác nhận mật khẩu mới" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
              </>
            ) : null}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant="text" disabled={busy} onClick={closeDialog}>Hủy</Button>
          {dialog === "phone" ? <Button disabled={busy} variant="contained" onClick={savePhone}>Lưu số điện thoại</Button> : null}
          {dialog === "recovery" ? <Button disabled={busy} variant="contained" onClick={challenge ? verifyRecovery : requestRecovery}>{challenge ? "Xác minh" : "Gửi mã xác minh"}</Button> : null}
          {dialog === "password" ? <Button disabled={busy} variant="contained" onClick={savePassword}>Lưu mật khẩu mới</Button> : null}
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function SectionTitle({ description, title }: { description: string; title: string }) {
  return <Box sx={{ borderBottom: 1, borderColor: "divider", p: 2.5 }}><Typography sx={{ fontWeight: 600 }}>{title}</Typography><Typography color="text.secondary" variant="body2">{description}</Typography></Box>;
}

function AccountRow({ actionLabel, detail, label, onAction, value }: { actionLabel?: string; detail?: string; label: string; onAction?: () => void; value: string }) {
  return <Stack direction="row" spacing={2} sx={{ alignItems: "center", p: 2.5 }}><Box sx={{ flex: 1 }}><Typography color="text.secondary" variant="caption">{label}</Typography><Typography sx={{ fontWeight: 600 }} variant="body2">{value}</Typography>{detail ? <Typography color="text.secondary" variant="caption">{detail}</Typography> : null}</Box>{actionLabel ? <Button variant="outlined" size="small" onClick={onAction}>{actionLabel}</Button> : null}</Stack>;
}

function accountStatusLabel(status?: string | null) {
  if (!status || status === "ACTIVE") return "Đang hoạt động";
  if (status === "LOCKED" || status === "SUSPENDED") return "Tạm khóa";
  return "Chờ kích hoạt";
}

function dialogTitle(dialog: AccountDialog) {
  if (dialog === "phone") return "Cập nhật số điện thoại";
  if (dialog === "recovery") return "Cập nhật email khôi phục";
  if (dialog === "password") return "Đổi mật khẩu";
  return "Tài khoản";
}

function initials(value: string) {
  return nameInitials(value);
}
