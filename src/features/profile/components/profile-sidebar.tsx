import ShieldCheck from "@mui/icons-material/SecurityRounded";
import UserRound from "@mui/icons-material/PersonRounded";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { DescriptionList, Meter, ProfileCard, ProfileTabButton } from "@/features/profile/components/profile-primitives";
import type { useProfilePageController } from "@/features/profile/hooks/use-profile-page-controller";
import { profileRoleLabel } from "@/features/profile/utils/profile-utils";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

export const PROFILE_TABS = [
  { id: "profile", title: "Thông tin hồ sơ", icon: <UserRound fontSize="small" /> },
  { id: "security", title: "Bảo mật", icon: <ShieldCheck fontSize="small" /> },
] as const;

export const profileTabId = (tab: string) => `profile-tab-${tab}`;
export const profilePanelId = (tab: string) => `profile-panel-${tab}`;

export function ProfileSidebar({
  account,
  activeTab,
  avatarUrl,
  completionPercent,
  form,
  initials,
  setActiveTab,
  showWorkRoleFields,
}: ReturnType<typeof useProfilePageController>) {
  const empty = "Chưa cập nhật";
  const facts = [
    ...(showWorkRoleFields
      ? [
          { label: "Chức danh", value: form.title || empty },
          { label: "Bộ phận", value: form.department || empty },
        ]
      : []),
    { label: "Số điện thoại", value: form.phone || empty },
  ];

  return (
    <Box component="aside" sx={{ display: "grid", gap: 2, height: "fit-content", position: { lg: "sticky" }, top: { lg: 32 } }}>
      <ProfileCard sx={{ p: 2.5 }}>
        <Box sx={{ alignItems: "center", display: "flex", gap: 1.75 }}>
          <Avatar
            alt={form.fullName || "Ảnh đại diện"}
            src={avatarUrl || undefined}
            sx={{ bgcolor: ergEnterpriseTokens.color.primarySofter, color: "primary.main", height: 56, width: 56 }}
          >
            <Typography color="inherit" component="span" variant="h4">
              {initials}
            </Typography>
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap variant="h6">
              {form.fullName || account?.email || "Tài khoản ERG"}
            </Typography>
            <Typography color="text.secondary" noWrap variant="body2">
              {account?.email}
            </Typography>
            <ErgStatusChip label={profileRoleLabel(account, showWorkRoleFields)} sx={{ mt: 0.75 }} tone="info" />
          </Box>
        </Box>

        <Box sx={{ mt: 2.5 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.75 }}>
            <Typography color="text.secondary" variant="caption">
              Hoàn thiện hồ sơ
            </Typography>
            <Typography color="text.primary" variant="caption">
              {completionPercent}%
            </Typography>
          </Box>
          <Meter label="Mức hoàn thiện hồ sơ" tone="primary" value={completionPercent} />
        </Box>

        <Box sx={{ borderTop: `1px solid ${ergEnterpriseTokens.color.divider}`, mt: 2.5, pt: 0.5 }}>
          <DescriptionList items={facts} />
        </Box>
      </ProfileCard>

      <ProfileCard
        aria-label="Cài đặt tài khoản"
        aria-orientation="vertical"
        onKeyDown={(event) => {
          // Two tabs only: any arrow key moves to the other one (WAI-ARIA tabs pattern).
          if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
          event.preventDefault();
          const next = activeTab === "profile" ? "security" : "profile";
          setActiveTab(next);
          document.getElementById(profileTabId(next))?.focus();
        }}
        role="tablist"
        sx={{ display: "grid", gap: 0.5, p: 1 }}
      >
        {PROFILE_TABS.map((tab) => (
          <ProfileTabButton
            active={activeTab === tab.id}
            icon={tab.icon}
            id={profileTabId(tab.id)}
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            panelId={profilePanelId(tab.id)}
            title={tab.title}
          />
        ))}
      </ProfileCard>
    </Box>
  );
}
