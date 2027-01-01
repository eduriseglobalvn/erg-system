import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgErrorState, ErgLoadingSkeleton } from "@/components/erg-mui/erg-feedback";
import { appleDesign } from "@/features/employee-management/components/apple-ui-tokens";
import {
  EmployeeSecurityTimeline,
} from "@/features/employee-management/components/employee-security-timeline";
import {
  useEmployeeCommands,
  useEmployeeDetail,
} from "@/features/employee-management/hooks/use-employee-management";
import { EmployeeActionBar } from "@/features/employee-management/components/employee-detail/action-bar";
import { EmployeeDetailTabs } from "@/features/employee-management/components/employee-detail/detail-tabs";
import { EmployeeEditDialog } from "@/features/employee-management/components/employee-detail/edit-dialog";
import { EmployeeInfoTab } from "@/features/employee-management/components/employee-detail/info-tab";
import { LoginLockAlert } from "@/features/employee-management/components/employee-detail/login-lock-alert";
import { EmployeeProfileHeader } from "@/features/employee-management/components/employee-detail/profile-header";
import { EmployeeRolesTab } from "@/features/employee-management/components/employee-detail/roles-tab";
import { EmployeeSessionsTab } from "@/features/employee-management/components/employee-detail/sessions-tab";
import { PurgeEmployeeDialog } from "@/features/employee-management/components/employee-list/purge-employee-dialog";
import { employeeStatusView, signInAfterUnlock } from "@/features/employee-management/lib/employee-display";
import { TEACHER_ROLE } from "@/features/employee-management/lib/teacher-type";
import { isPlatformAdmin } from "@/features/rbac/lib/can";
import type { EmployeeDetail, TeacherType } from "@/features/employee-management/types/employee-management";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { ergAlpha } from "@/themes/erg-color-schemes";
import { useMyAccess } from "@/platform/auth/access/my-access";

type ConfirmAction = "STATUS" | "RESET" | null;

export function EmployeeDetailDrawer({
  tenantId,
  userId,
  onClose,
}: {
  onClose: () => void;
  tenantId: string;
  userId?: string;
}) {
  const myAccess = useMyAccess();
  const canManage = myAccess.canButton("admin.employees", "manage");
  const canReadSecurityLog = myAccess.mayRead("users.activity.read");
  const query = useEmployeeDetail(tenantId, userId);
  const commands = useEmployeeCommands(tenantId);
  const [tab, setTab] = useState(0);
  const [editing, setEditing] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [sessionToRevoke, setSessionToRevoke] = useState<string>();
  const [purging, setPurging] = useState(false);
  const [temporaryCredential, setTemporaryCredential] = useState<string>();
  const [form, setForm] = useState({
    departmentId: "",
    employeeCode: "",
    employmentType: "",
    experienceSummary: "",
    experienceYears: "",
    fullName: "",
    jobTitle: "",
    managerId: "",
    phone: "",
    teacherType: "REGULAR",
    workLocation: "",
  });

  const employee = query.data;
  const account = employee?.account.user;
  const profile = employee?.profile;
  const isTeacher = Boolean(account?.roles?.includes(TEACHER_ROLE));

  useEffect(() => {
    // A background refetch must not overwrite what the user is typing.
    if (!employee || editing) return;
    setForm({
      departmentId: profile?.departmentId ?? "",
      employeeCode: profile?.employeeCode ?? "",
      employmentType: profile?.employmentType ?? "",
      experienceSummary: profile?.experienceSummary ?? "",
      experienceYears: profile?.experienceYears == null ? "" : String(profile.experienceYears),
      fullName: String(account?.fullName ?? ""),
      jobTitle: profile?.jobTitle ?? "",
      managerId: profile?.managerId ?? "",
      phone: String(account?.phone ?? ""),
      teacherType: profile?.teacherType ?? "REGULAR",
      workLocation: profile?.workLocation ?? "",
    });
  }, [account, editing, employee, profile]);

  const set = (name: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [name]: value }));

  const save = async () => {
    if (!userId) return;
    try {
      await commands.update.mutateAsync({
      payload: {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        profile: {
          departmentId: form.departmentId.trim() || undefined,
          employeeCode: form.employeeCode.trim(),
          employmentType: form.employmentType.trim() || undefined,
          experienceSummary: form.experienceSummary.trim() || undefined,
          experienceYears: form.experienceYears ? Number(form.experienceYears) : undefined,
          jobTitle: form.jobTitle.trim() || undefined,
          managerId: form.managerId.trim() || undefined,
          teacherType: isTeacher ? (form.teacherType as TeacherType) : undefined,
          workLocation: form.workLocation.trim() || undefined,
          // The form does not edit these, and the backend clears what a profile update leaves out.
          emergencyContact: profile?.emergencyContact,
          joinedAt: profile?.joinedAt ?? undefined,
          terminatedAt: profile?.terminatedAt ?? undefined,
        },
      },
      userId,
    });
    } catch {
      return; // keep the form open so edits are not lost; the global handler already toasted the error
    }
    setEditing(false);
  };

  const confirm = async () => {
    if (!userId || !account) return;
    try {
    if (confirmAction === "STATUS") {
      await commands.status.mutateAsync({
        status: account.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
        userId,
      });
    }
    if (confirmAction === "RESET") {
      const result = await commands.resetCredential.mutateAsync({
        delivery: "ONE_TIME_PASSWORD",
        userId,
      });
      if (result.oneTimePassword) setTemporaryCredential(result.oneTimePassword);
    }
    } catch {
      return; // global handler already toasted; keep the dialog open
    }
    setConfirmAction(null);
  };

  const revokeSession = async () => {
    if (!userId || !sessionToRevoke) return;
    try {
      await commands.revokeSession.mutateAsync({ sessionId: sessionToRevoke, userId });
    } catch {
      return; // global handler already toasted
    }
    setSessionToRevoke(undefined);
  };

  const unlockLogin = async () => {
    if (!userId) return;
    let user: EmployeeDetail["account"]["user"];
    try {
      user = (await commands.unlockLogin.mutateAsync({ userId })).account.user;
    } catch {
      return; // global handler already toasted
    }
    const signIn = signInAfterUnlock(user);
    if (signIn === "blocked") {
      toast.warning(`Đã gỡ khoá do nhập sai mật khẩu, nhưng nhân sự vẫn chưa đăng nhập được vì tài khoản đang ở trạng thái «${employeeStatusView(user.status).label}».`);
    } else if (signIn === "ready") {
      toast.success("Đã mở khoá đăng nhập. Nhân sự đăng nhập lại được ngay bằng mật khẩu hiện tại.");
    } else {
      toast.success("Đã gỡ khoá do nhập sai mật khẩu.");
    }
  };

  return (
    <>
      <Drawer
        anchor="right"
        open={Boolean(userId)}
        onClose={onClose}
        slotProps={{
          paper: {
            sx: {
              bgcolor: "#FFFFFF",
              borderLeft: `1px solid ${appleDesign.colors.border}`,
              borderRadius: { sm: "24px 0 0 24px", xs: 0 },
              boxShadow: "-12px 0 40px rgba(0, 0, 0, 0.08)",
              display: "flex",
              flexDirection: "column",
              height: "100%",
              overflow: "hidden",
              width: { md: 680, sm: 580, xs: "100%" },
            },
          },
        }}
      >
        {/* Top bar with back/close */}
        <Box
          sx={{
            alignItems: "center",
            borderBottom: `1px solid ${appleDesign.colors.border}`,
            display: "flex",
            justifyContent: "space-between",
            px: 3,
            py: 1.75,
          }}
        >
          <Box>
            <Typography
              variant="overline"
              sx={{
                color: appleDesign.colors.textTertiary,
                fontSize: "0.72rem",
                fontWeight: 600,
                letterSpacing: "0.08em",
              }}
            >
              Hồ sơ nhân sự
            </Typography>
            <Typography
              variant="h6"
              sx={{
                color: appleDesign.colors.textPrimary,
                fontWeight: 600,
                letterSpacing: "-0.02em",
                lineHeight: 1.25,
              }}
            >
              {String(account?.fullName ?? "Chi tiết nhân sự")}
            </Typography>
          </Box>
          <IconButton
            aria-label="Đóng hồ sơ nhân sự"
            onClick={onClose}
            size="small"
            sx={{
              bgcolor: "rgba(0, 0, 0, 0.04)",
              color: appleDesign.colors.textSecondary,
              transition: "all 0.15s ease",
              "&:hover": {
                bgcolor: "rgba(0, 0, 0, 0.08)",
                color: appleDesign.colors.textPrimary,
              },
            }}
          >
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </Box>

        {/* Content scroll area */}
        <Box sx={{ flex: 1, overflowY: "auto", p: { md: 3, xs: 2 } }}>
          {query.isPending ? <ErgLoadingSkeleton rows={7} /> : null}
          {query.isError ? (
            <ErgErrorState
              title="Không tải được nhân sự"
              description="Tài khoản không tồn tại trong tổ chức hiện tại hoặc bạn không có quyền xem."
            />
          ) : null}

          {employee && userId ? (
            <>
              {/* Profile Card Header */}
              <EmployeeProfileHeader account={account} profile={profile} />

              {employee.loginLockedUntil ? (
                <LoginLockAlert
                  lockedUntil={employee.loginLockedUntil}
                  onUnlock={canManage ? () => void unlockLogin() : undefined}
                  unlocking={commands.unlockLogin.isPending}
                />
              ) : null}

              {/* Action Buttons Bar */}
              {canManage ? <EmployeeActionBar
                account={account}
                onEdit={() => setEditing(true)}
                onPurge={isPlatformAdmin() ? () => setPurging(true) : undefined}
                onResetCredential={() => setConfirmAction("RESET")}
                onToggleStatus={() => setConfirmAction("STATUS")}
              /> : null}

              {/* Temporary Credential Callout */}
              {temporaryCredential ? (
                <Box
                  sx={{
                    bgcolor: ergAlpha(ergEnterpriseTokens.color.warning, 0.08),
                    border: `1px solid rgba(255, 149, 0, 0.3)`,
                    borderRadius: "14px",
                    mb: 2.5,
                    p: 2,
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      color: appleDesign.colors.amberText,
                      display: "block",
                      fontWeight: 600,
                      mb: 0.5,
                    }}
                  >
                    Mật khẩu tạm — chỉ hiển thị lần này
                  </Typography>
                  <Typography
                    sx={{
                      color: appleDesign.colors.textPrimary,
                      fontFamily: "JetBrains Mono, monospace",
                      fontSize: "1.1rem",
                      fontWeight: 600,
                      letterSpacing: "0.05em",
                    }}
                  >
                    {temporaryCredential}
                  </Typography>
                </Box>
              ) : null}

              {/* Apple Segmented Control Tabs */}
              <EmployeeDetailTabs securityLog={canReadSecurityLog} tab={tab} onChange={setTab} />

              {/* Tab 0: Information Cards */}
              {tab === 0 ? <EmployeeInfoTab account={account} profile={profile} /> : null}

              {/* Tab 1: Roles & Scope */}
              {tab === 1 && userId ? <EmployeeRolesTab account={account} profile={profile} tenantId={tenantId} userId={userId} /> : null}

              {/* Tab 2: Sessions */}
              {tab === 2 ? (
                <EmployeeSessionsTab sessions={employee.account.sessions} onRevoke={canManage ? setSessionToRevoke : undefined} />
              ) : null}

              {/* Tab 3: Security Log */}
              {tab === 3 && canReadSecurityLog ? (
                <EmployeeSecurityTimeline tenantId={tenantId} userId={userId} />
              ) : null}
            </>
          ) : null}
        </Box>
      </Drawer>

      {/* Apple-style Edit Dialog */}
      <EmployeeEditDialog
        form={form}
        hasProfile={Boolean(profile)}
        isTeacher={isTeacher}
        onChange={set}
        onClose={() => setEditing(false)}
        onSave={save}
        open={editing}
        saving={commands.update.isPending}
      />

      <ErgConfirmDialog
        confirmLabel="Xác nhận"
        description={
          confirmAction === "RESET"
            ? "Hệ thống sẽ tạo mật khẩu tạm dùng một lần, đăng xuất các phiên cũ và bắt buộc đổi mật khẩu ở lần đăng nhập kế tiếp."
            : "Thay đổi trạng thái có thể thu hồi toàn bộ phiên đăng nhập của nhân sự."
        }
        destructive
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => void confirm()}
        open={Boolean(confirmAction)}
        title={confirmAction === "RESET" ? "Đặt lại mật khẩu" : "Xác nhận đổi trạng thái"}
      />

      <PurgeEmployeeDialog
        onClose={() => setPurging(false)}
        onDeleted={onClose}
        target={purging && userId ? { email: account?.email, fullName: account?.fullName, id: userId } : undefined}
        tenantId={tenantId}
      />

      <ErgConfirmDialog
        confirmLabel="Thu hồi phiên"
        description="Thiết bị sẽ bị đăng xuất ở lần tải trang kế tiếp. Thao tác được ghi vào nhật ký."
        destructive
        onCancel={() => setSessionToRevoke(undefined)}
        onConfirm={() => void revokeSession()}
        open={Boolean(sessionToRevoke)}
        title="Thu hồi phiên đăng nhập"
      />
    </>
  );
}
