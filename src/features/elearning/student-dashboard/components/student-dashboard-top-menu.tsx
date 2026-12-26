import { nameInitials } from "@/domain/formatters/format-initials";
import type { ReactNode } from "react";
import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined";
import MessageSquare from "@mui/icons-material/ForumOutlined";
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import { useNewYearSidebar } from "@/features/elearning/student-dashboard/hooks/use-new-year-sidebar";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { OfflineShellStatus } from "@/components/erg-mui/offline";
import { type ElearningViewerSession, viewerAccountPortal } from "@/platform/auth/api/elearning-viewer-session";
import { useMyAvatarUrl } from "@/platform/auth/hooks/use-my-avatar";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { NAV_BORDER, NAV_CARD_RADIUS, NAV_CARD_SHADOW } from "@/components/portal/portal-sidebar-styles";
import { PortalSidebarWorkspaceHeader } from "@/components/portal/portal-sidebar-workspace-header";
import type { DashboardCopy, StudentDiscussionNotification, StudentPageKey } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import type { StudentDashboardProfile } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { MUI_TEXT, MUI_MUTED, MUI_BORDER, MUI_DIVIDER } from "@/features/elearning/student-dashboard/components/student-dashboard-workspace-styles";
import { NoelSidebarHead, useNoelSidebar } from "@/features/elearning/student-dashboard/components/student-noel-sidebar";
import { StudentSidebar } from "@/features/elearning/student-dashboard/components/student-sidebar";
import type { StudentSidebarData } from "@/features/elearning/student-dashboard/hooks/use-student-sidebar-data";
import { useStudentExtraIcons } from "@/features/elearning/student-dashboard/utils/student-nav-icons";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { noelStudentSx } from "@/themes/erg-seasonal-noel-student";

const TITLED_BY_PAGE = new Set<StudentPageKey>(["overview", "assignments", "practice", "scores", "ranking", "discussion", "messages", "announcements", "account", "shop"]);

/** Canvas ".desk": 16px padding and gap around a 232px floating sidebar card (spec 7.0). */
const DESK_GAP = 16;
const SIDEBAR_CARD_WIDTH = 232;

export function TopMenuShell({
  account, activePage, children, copy, dashboardProfile,
  notificationAnchor, notifications, shopCoins, sidebarData, todoCount, unreadAnnouncementCount, messageUnreadCount,
  onAccountOpen, onHelpOpen, onTierOpen, onNotificationClose, onNotificationClick,
  onNotificationOpen, onPageChange, onSignOut,
}: {
  account: ElearningViewerSession | null;
  activePage: StudentPageKey;
  children?: ReactNode;
  copy: DashboardCopy;
  dashboardProfile: StudentDashboardProfile;
  notificationAnchor: HTMLElement | null;
  notifications: StudentDiscussionNotification[];
  /** Coins for the sidebar PET shop row; undefined hides it. */
  shopCoins?: number;
  sidebarData: StudentSidebarData;
  todoCount: number;
  unreadAnnouncementCount: number;
  messageUnreadCount?: number;
  onAccountOpen: () => void;
  onHelpOpen?: () => void;
  onTierOpen?: () => void;
  onNotificationClose: () => void;
  onNotificationClick: (threadId: string, replyId?: string) => void;
  onNotificationOpen: (element: HTMLElement) => void;
  onPageChange: (page: StudentPageKey) => void;
  onSignOut: () => void;
}) {
  const unreadDiscussionCount = notifications.filter((item) => item.unread).length;
  const totalUnread = unreadAnnouncementCount + unreadDiscussionCount;
  const studentName = account?.name || dashboardProfile.name || "Học sinh";
  const currentNav = copy.navItems.find((item) => item.key === activePage);
  const currentPageLabel = currentNav?.label ?? (activePage === "account" ? copy.accountTitle : "Bài tập");

  const workspaces = getAuthScope().session?.workspaces ?? [];
  const avatarUrl = useMyAvatarUrl(viewerAccountPortal(account), Boolean(account));
  const noelTime = useNoelSidebar();
  const newYear = useNewYearSidebar();
  // A plain student has nowhere to switch to, so the switcher only shows for accounts with another workspace (e.g. teacher).
  const hasSwitcher = workspaces.some((workspace) => workspace !== "STUDENT");
  const { Bell: BellIcon } = useStudentExtraIcons();

  return (
    <Box className="erg-student-ground" sx={{
      bgcolor: ergEnterpriseTokens.color.surfaceMuted,
      color: MUI_TEXT, display: "flex", flexDirection: { xs: "column", md: "row" }, minHeight: "100vh", position: "relative",
    }}>
      {/* Same floating card as the admin/teacher sidebar: shell radius, float shadow, token width. */}
      <Box component="aside" sx={{
        bgcolor: "background.paper", border: `1px solid ${NAV_BORDER}`, borderRadius: NAV_CARD_RADIUS, boxShadow: NAV_CARD_SHADOW,
        display: "flex", flexDirection: "column", flexShrink: 0, height: { md: `calc(100vh - ${DESK_GAP * 2}px)` },
        m: { xs: 1.5, md: `${DESK_GAP}px` }, mr: { md: 0 }, p: { xs: 1.25, md: "14px 10px 10px" }, position: { md: "sticky" },
        top: { md: DESK_GAP }, width: { xs: "calc(100% - 24px)", md: SIDEBAR_CARD_WIDTH }, zIndex: 12,
        ...(noelTime ? noelStudentSx.sidebar(noelTime) : {}),
        ...(newYear ? newYear.sidebarSx : {}),
      }}>
        {noelTime ? <NoelSidebarHead time={noelTime} /> : null}
        {hasSwitcher ? (
          <Box className="noel-switcher" sx={{ mb: noelTime ? 0.75 : 1.5, position: "relative" }}><PortalSidebarWorkspaceHeader active collapsed={false} fluid portalInfo={{ name: "Học sinh", workspaceCapabilities: workspaces }} /></Box>
        ) : null}
        <StudentSidebar
          activePage={activePage} avatarUrl={avatarUrl} data={sidebarData} initials={nameInitials(studentName) || "HS"} name={studentName} shopCoins={shopCoins} signedIn={Boolean(account)}
          todoCount={todoCount} unreadCount={unreadAnnouncementCount} messageUnreadCount={messageUnreadCount}
          notificationSlot={(
            <Tooltip title={copy.notificationTitle}>
              <IconButton aria-label={copy.notificationTitle} onClick={(e) => onNotificationOpen(e.currentTarget)} sx={{ color: "text.secondary", flexShrink: 0, height: 36, width: 36 }}>
                <Badge badgeContent={totalUnread} color="error" slotProps={{ badge: { className: "erg-student-badge" } }}><BellIcon /></Badge>
              </IconButton>
            </Tooltip>
          )}
          onAccountOpen={onAccountOpen} onHelpOpen={onHelpOpen} onTierOpen={onTierOpen} onPageChange={onPageChange} onSignOut={onSignOut}
        />
      </Box>

      {/* Main content right side */}
      <Box sx={{ display: "flex", flex: 1, flexDirection: "column", minWidth: 0, p: { xs: 1.5, md: `${DESK_GAP + 8}px ${DESK_GAP + 8}px 32px` } }}>
        {/* Design has no bar above the page: ranking, tier, inbox, discussion and assignment pages carry their own title. */}
        {TITLED_BY_PAGE.has(activePage) ? null : <Typography variant="h5" component="h1" sx={{ mb: 2, px: { xs: 0.5, md: 0 } }}>{currentPageLabel}</Typography>}

        {/* The dashboard is kept for 24 h offline: say when what is shown may be old. */}
        <Box sx={{ mb: 2, "&:empty": { display: "none" } }}><OfflineShellStatus /></Box>
        <Box component="main" sx={{ flex: 1, minWidth: 0, width: "100%" }}>
          {children}
        </Box>

        <ElearningFooter />
      </Box>

      <Menu
        anchorEl={notificationAnchor}
        open={Boolean(notificationAnchor)}
        onClose={onNotificationClose}
        slotProps={{
          paper: { sx: { borderColor: MUI_DIVIDER, borderRadius: `${ergEnterpriseTokens.radius.lg}px`, maxWidth: "calc(100vw - 24px)", mt: 1, width: 360 } },
        }}
      >
        <Box sx={{ px: 2, py: 1.5 }}>
          <Typography variant="subtitle2">{copy.notificationTitle}</Typography>
          {totalUnread ? <Typography variant="caption" color="text.secondary">{`${totalUnread} cập nhật chưa đọc`}</Typography> : null}
        </Box>
        <Divider />
        {/* The badge also counts unread inbox items, so the list has to lead to them (BUG-068). */}
        {unreadAnnouncementCount > 0 ? (
          <MenuItem onClick={() => { onNotificationClose(); onPageChange("announcements"); }} sx={{ alignItems: "center", gap: 1.25, py: 1.25, whiteSpace: "normal" }}>
            <Box sx={{ bgcolor: ergEnterpriseTokens.color.primarySoft, borderRadius: 1.5, color: "primary.main", display: "grid", flex: "0 0 32px", height: 32, placeItems: "center", width: 32 }}>
              <InboxOutlinedIcon fontSize="small" />
            </Box>
            <Typography variant="subtitle2" sx={{ color: MUI_TEXT }}>{`${unreadAnnouncementCount} thông báo chưa đọc trong Hộp thư`}</Typography>
          </MenuItem>
        ) : null}
        {notifications.length ? (
          notifications.map((notification) => (
            <MenuItem key={notification.id} onClick={() => onNotificationClick(notification.threadId, notification.replyId)} sx={{ alignItems: "flex-start", gap: 1.25, py: 1.25, whiteSpace: "normal" }}>
              <Box sx={{ bgcolor: notification.unread ? ergEnterpriseTokens.color.primarySoft : "action.hover", borderRadius: 1.5, color: notification.unread ? "primary.main" : MUI_MUTED, display: "grid", flex: "0 0 32px", height: 32, placeItems: "center", width: 32 }}>
                <MessageSquare sx={{ fontSize: 16 }} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ color: MUI_TEXT, fontWeight: 600, lineHeight: 1.35 }}>{notification.primaryText}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.25 }}>{notification.secondaryText}</Typography>
              </Box>
            </MenuItem>
          ))
        ) : unreadAnnouncementCount > 0 ? null : (
          <MenuItem disabled>{copy.notificationEmpty}</MenuItem>
        )}
      </Menu>
    </Box>
  );
}

export function ElearningFooter() {
  return (
    <Box className="ny-onground" component="footer" sx={{ alignItems: "center", borderTop: `1px solid ${MUI_BORDER}`, display: "flex", justifyContent: "space-between", mt: 4, pt: 2, pb: 1 }}>
      <Typography variant="caption" color="text.secondary">© {new Date().getFullYear()} ERG Edurise Global</Typography>
      <Typography variant="caption" color="text.secondary">Cổng học sinh</Typography>
    </Box>
  );
}
