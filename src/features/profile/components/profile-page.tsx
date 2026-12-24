import ArrowLeft from "@mui/icons-material/ArrowBackRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { Link, useLocation } from "@tanstack/react-router";
import { ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { DeviceSessionsCard } from "@/features/profile/components/profile-device-sessions";
import { ProfileFormPanel, SecurityPanel } from "@/features/profile/components/profile-panels";
import { ProfileSidebar, profilePanelId, profileTabId } from "@/features/profile/components/profile-sidebar";
import { useProfilePageController } from "@/features/profile/hooks/use-profile-page-controller";
import { adminPath, studentPath, teacherPath } from "@/platform/workspaces/workspace-paths";

/** `embedded`: rendered inside a workspace shell, which already gives the page its <main>, padding and way home. */
export function ProfilePage({ embedded = false }: { embedded?: boolean }) {
  const location = useLocation();
  const workspaceHomePath = location.pathname.startsWith("/admin")
    ? adminPath("/")
    : location.pathname.startsWith("/student")
      ? studentPath("/")
      : location.pathname.startsWith("/teacher")
        ? teacherPath("/")
        : "/";
  const controller = useProfilePageController();
  const {
    account,
    activeTab,
    canChangePassword,
    changePassword,
    form,
    isLoading,
    isSavingPassword,
    isSavingProfile,
    passwordForm,
    passwordScore,
    profileNotice,
    saveProfile,
    securityNotice,
    setShowPasswords,
    showPasswords,
    showWorkRoleFields,
    update,
    updatePasswordField,
  } = controller;

  return (
    <Box component={embedded ? "div" : "main"} sx={embedded ? undefined : { bgcolor: "background.default", color: "text.primary", minHeight: "100vh", px: { xs: 2, md: 4 }, py: { xs: 2.5, md: 4 } }}>
      <Box sx={{ marginInline: "auto", maxWidth: "72rem", width: "100%" }}>
        {embedded ? null : (
          <Button component={Link} startIcon={<ArrowLeft fontSize="small" />} sx={{ ml: -1, mb: 1 }} to={workspaceHomePath} variant="text">
            Về trang chủ
          </Button>
        )}
        <ErgPageHeader description="Quản lý thông tin cá nhân và cách bạn đăng nhập vào ERG." title="Hồ sơ" />

        <Box sx={{ alignItems: "start", display: "grid", gap: 3, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "300px minmax(0, 1fr)" } }}>
          <ProfileSidebar {...controller} />

          <Box aria-labelledby={profileTabId(activeTab)} id={profilePanelId(activeTab)} role="tabpanel" sx={{ minWidth: 0 }}>
            {isLoading ? (
              <Box aria-busy="true" sx={{ display: "grid", gap: 1, mb: 2 }}>
                <ErgSkeleton height={20} variant="rounded" width="40%" />
                <ErgSkeleton height={16} variant="rounded" width="25%" />
              </Box>
            ) : null}
            {activeTab === "profile" ? (
              <ProfileFormPanel
                account={account}
                form={form}
                isSaving={isSavingProfile}
                notice={profileNotice}
                showWorkRoleFields={showWorkRoleFields}
                onSave={saveProfile}
                onUpdate={update}
              />
            ) : (
              <Box sx={{ display: "grid", gap: 2.5 }}>
                <SecurityPanel
                  account={account}
                  canChangePassword={canChangePassword}
                  form={passwordForm}
                  isSaving={isSavingPassword}
                  notice={securityNotice}
                  onChangePassword={changePassword}
                  onTogglePasswords={() => setShowPasswords((value) => !value)}
                  onUpdate={updatePasswordField}
                  passwordScore={passwordScore}
                  showPasswords={showPasswords}
                />
                <DeviceSessionsCard accountId={account?.id} />
              </Box>
            )}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
