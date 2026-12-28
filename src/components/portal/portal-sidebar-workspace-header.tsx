"use client";

import { useState, type ReactNode } from "react";
import AdminPanelSettingsRoundedIcon from "@mui/icons-material/AdminPanelSettingsRounded";
import BusinessRoundedIcon from "@mui/icons-material/BusinessRounded";
import DevicesRoundedIcon from "@mui/icons-material/DevicesRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import UnfoldMoreRoundedIcon from "@mui/icons-material/UnfoldMoreRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useLocation } from "@tanstack/react-router";

import { isAmsHost, type Workspace } from "@/platform/workspaces/workspace-domain";
import {
  canonicalCrmWorkspaceHostForRuntime,
  canonicalLmsWorkspaceHostForRuntime,
} from "@/platform/workspaces/workspace-route";
import { workspaceCapabilities, workspacesFromLegacyPortals } from "@/platform/workspaces/workspace-switcher";
import { ergAlpha } from "@/themes/erg-color-schemes";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import type { PortalInfo } from "./ErgPortalLayout";
import {
  brandTileSx,
  NAV_BORDER,
  NAV_CARD_SHADOW,
  NAV_FS,
  NAV_FW,
  NAV_HOVER_BG,
  NAV_ICON_SIZE,
  NAV_ITEM_RADIUS,
  NAV_ON_PRIMARY,
  NAV_PADDING,
  NAV_PRIMARY,
  NAV_RAISED_RADIUS,
  NAV_TILE_SIZE,
  NAV_TONES,
  type NavTone,
} from "./portal-sidebar-styles";

function workspaceFromPath(
  pathname: string,
  hostname = typeof window === "undefined" ? "" : window.location.hostname,
): Workspace {
  const segment = pathname.split("/").filter(Boolean)[0];
  const host = hostname.toLowerCase();
  if (segment === "admin") return "ADMIN";
  if (segment === "student") return "STUDENT";
  if (host === canonicalCrmWorkspaceHostForRuntime(hostname)) return "CRM";
  if (host === "crm.erg.edu.local" || host === "crm.erg.edu.vn") return "CRM";
  if (host === "lcms.erg.edu.local") return "ADMIN";
  if (segment === "crm") return "CRM";
  if (segment === "ams" || isAmsHost(host)) return "AMS";
  return "TEACHER";
}

function runtimeOriginForWorkspace(workspace: Workspace) {
  if (typeof window === "undefined") return undefined;
  const host =
    workspace === "CRM"
      ? canonicalCrmWorkspaceHostForRuntime(window.location.hostname)
      : canonicalLmsWorkspaceHostForRuntime(window.location.hostname);
  const port = window.location.port;
  const hostWithPort = port && port !== "80" && port !== "443" ? `${host}:${port}` : host;
  return `${window.location.protocol}//${hostWithPort}`;
}

export const WORKSPACE_META: Record<
  Workspace,
  { label: string; subtitle: string; icon: ReactNode; localPath: string; tone: NavTone }
> = {
  ADMIN: { label: "Admin LMS", subtitle: "Quản trị hệ thống", icon: <AdminPanelSettingsRoundedIcon />, localPath: "/admin", tone: "indigo" },
  TEACHER: { label: "Giáo viên", subtitle: "Không gian giảng dạy", icon: <SchoolRoundedIcon />, localPath: "/teacher/home", tone: "blue" },
  STUDENT: { label: "Học sinh", subtitle: "Cổng học tập & bài tập", icon: <MenuBookRoundedIcon />, localPath: "/student", tone: "green" },
  CRM: { label: "CRM Tuyển sinh", subtitle: "Quản lý khách hàng", icon: <BusinessRoundedIcon />, localPath: "/", tone: "orange" },
  AMS: { label: "Thiết bị (AMS)", subtitle: "Quản lý tài sản CNTT", icon: <DevicesRoundedIcon />, localPath: "/ams", tone: "teal" },
};

const SOFT_BG = ergEnterpriseTokens.color.surfaceSubtle;
const PLAIN_VEIL = ergAlpha(NAV_ON_PRIMARY, 0.16);
const SURFACE = ergEnterpriseTokens.color.surface;

/** Solid brand square of the current portal; `soft` is the tinted one of a portal to switch to. */
function WorkspaceTile({ workspace, size, soft = false }: { workspace: Workspace; size: number; soft?: boolean }) {
  // AMS has its own brand mark (same file as its PWA icon).
  if (workspace === "AMS") {
    return <Box alt="" component="img" src="/ams-icon-192.png" sx={{ borderRadius: NAV_ITEM_RADIUS, display: "block", flexShrink: 0, height: size, width: size }} />;
  }
  const tone = NAV_TONES[WORKSPACE_META[workspace].tone];
  return (
    <Box
      className={soft ? undefined : "erg-brand-tile"}
      sx={{ ...brandTileSx(size), ...(soft ? { background: tone.background, color: tone.border } : {}), "& .MuiSvgIcon-root": { fontSize: NAV_ICON_SIZE } }}
    >
      {WORKSPACE_META[workspace].icon}
    </Box>
  );
}

/**
 * Brand header of the sidebar and the only portal switcher: a solid logo tile plus the current
 * portal name; clicking it opens the list of portals the user can access. Collapsed = tile only.
 */
export function PortalSidebarWorkspaceHeader({
  active = true,
  collapsed,
  fluid = false,
  onNavigate,
  plain = false,
  portalInfo,
}: {
  /** When false the header is hidden from assistive tech and focus. */
  active?: boolean;
  collapsed: boolean;
  /** Plain bordered block (no sidebar padding), used by the student dashboard menu. */
  fluid?: boolean;
  onNavigate?: (path: string) => void;
  /** No card around it: a season's theme paints the sidebar head itself. */
  plain?: boolean;
  portalInfo?: PortalInfo;
}) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const pathname = useLocation()?.pathname || "";

  const current = workspaceFromPath(pathname);
  const meta = WORKSPACE_META[current];

  const sessionWorkspaces = typeof window !== "undefined" ? getAuthScope().session?.workspaces : undefined;
  const granted = portalInfo?.workspaceCapabilities?.length
    ? [...portalInfo.workspaceCapabilities]
    : sessionWorkspaces?.length
      ? [...sessionWorkspaces]
      : workspacesFromLegacyPortals(portalInfo?.workspacePortals ?? [], current);
  const capabilities = workspaceCapabilities(granted, current, pathname, {
    originForWorkspace: runtimeOriginForWorkspace,
  });
  const canSwitch = capabilities.length >= 2;
  const triggerProps = {
    "aria-expanded": Boolean(anchorEl),
    "aria-haspopup": canSwitch ? ("menu" as const) : undefined,
    "aria-label": `Không gian làm việc: ${meta.label}`,
    onClick: (event: { currentTarget: HTMLElement }) => canSwitch && setAnchorEl(event.currentTarget),
  };

  const handleSelectWorkspace = (target: Workspace, fallbackHref?: string) => {
    setAnchorEl(null);
    window.localStorage?.setItem("erg_last_workspace", target);
    const targetPath = WORKSPACE_META[target]?.localPath ?? fallbackHref ?? "/";
    if (onNavigate) onNavigate(targetPath);
    else window.location.assign(targetPath);
  };

  return (
    <Box
      aria-hidden={!active}
      inert={!active}
      sx={{
        display: "flex",
        justifyContent: collapsed ? "center" : "flex-start",
        ...(fluid ? {} : { pb: 1, pt: `${NAV_PADDING}px`, px: `${NAV_PADDING}px` }),
      }}
    >
      {collapsed ? (
        <Tooltip placement="right" title={`${meta.label} • ${meta.subtitle}`}>
          <ButtonBase {...triggerProps} sx={{ borderRadius: NAV_ITEM_RADIUS, cursor: canSwitch ? "pointer" : "default" }}>
            <WorkspaceTile size={NAV_TILE_SIZE} workspace={current} />
          </ButtonBase>
        </Tooltip>
      ) : (
        <ButtonBase
          {...triggerProps}
          sx={{
            alignItems: "center",
            bgcolor: anchorEl ? NAV_HOVER_BG : fluid ? "transparent" : SOFT_BG,
            border: `1px solid ${anchorEl ? NAV_PRIMARY : NAV_BORDER}`,
            borderRadius: NAV_RAISED_RADIUS,
            cursor: canSwitch ? "pointer" : "default",
            gap: "10px",
            justifyContent: "flex-start",
            p: "6px 8px 6px 6px",
            textAlign: "left",
            transition: "background-color 200ms, border-color 200ms",
            width: "100%",
            "@media (hover: hover)": { "&:hover": canSwitch ? { bgcolor: NAV_HOVER_BG, borderColor: NAV_PRIMARY } : {} },
            // A season's head is dark with light words: only a faint veil under the pointer and while the list is open.
            ...(plain
              ? { bgcolor: anchorEl ? PLAIN_VEIL : "transparent", border: "none", borderRadius: NAV_ITEM_RADIUS, p: "0 8px 0 0", "@media (hover: hover)": { "&:hover": canSwitch ? { bgcolor: PLAIN_VEIL } : {} } }
              : {}),
          }}
        >
          <WorkspaceTile size={plain ? NAV_TILE_SIZE : NAV_TILE_SIZE - 4} workspace={current} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography noWrap sx={{ color: "text.primary", fontSize: plain ? NAV_FS.title : NAV_FS.label, fontWeight: NAV_FW.semi, lineHeight: 1.3 }}>
              {meta.label}
            </Typography>
            <Typography noWrap sx={{ color: "text.secondary", fontSize: NAV_FS.caption, lineHeight: 1.3 }}>
              {meta.subtitle}
            </Typography>
          </Box>
          {canSwitch && (plain || fluid) ? <UnfoldMoreRoundedIcon sx={{ color: "text.secondary", flexShrink: 0, fontSize: NAV_ICON_SIZE }} /> : null}
          {canSwitch && !plain && !fluid ? (
            <Box sx={{ alignItems: "center", bgcolor: SURFACE, border: `1px solid ${NAV_BORDER}`, borderRadius: "8px", color: "text.secondary", display: "flex", flexShrink: 0, height: 24, justifyContent: "center", width: 24 }}>
              <UnfoldMoreRoundedIcon sx={{ fontSize: NAV_ICON_SIZE - 4 }} />
            </Box>
          ) : null}
        </ButtonBase>
      )}

      {canSwitch ? (
        <Menu
          anchorEl={anchorEl}
          anchorOrigin={collapsed ? { horizontal: "right", vertical: "top" } : { horizontal: "left", vertical: "bottom" }}
          onClose={() => setAnchorEl(null)}
          open={Boolean(anchorEl)}
          slotProps={{
            paper: {
              sx: {
                border: `1px solid ${NAV_BORDER}`,
                borderRadius: NAV_RAISED_RADIUS,
                boxShadow: NAV_CARD_SHADOW,
                ml: collapsed ? 1.5 : 0,
                minWidth: 264,
                mt: collapsed ? 0 : 0.75,
                p: "6px",
                "& .MuiList-root": { p: 0 },
              },
            },
            root: { sx: { zIndex: 1400 } },
          }}
          transformOrigin={{ horizontal: "left", vertical: "top" }}
        >
          <Typography
            component="div"
            sx={{ color: "text.secondary", fontSize: NAV_FS.caption, fontWeight: NAV_FW.semi, px: "10px", py: "6px" }}
          >
            Không gian làm việc
          </Typography>
          {capabilities.map((cap) => {
            const isCurrent = cap.workspace === current;
            const target = WORKSPACE_META[cap.workspace] ?? WORKSPACE_META.TEACHER;
            return (
              <MenuItem
                key={cap.workspace}
                onClick={() => handleSelectWorkspace(cap.workspace, cap.href)}
                selected={isCurrent}
                sx={{ borderRadius: NAV_ITEM_RADIUS, gap: "12px", my: "2px", px: "8px", py: "8px", "&.Mui-selected, &.Mui-selected:hover": { bgcolor: NAV_HOVER_BG } }}
              >
                <WorkspaceTile size={36} soft={!isCurrent} workspace={cap.workspace} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography noWrap sx={{ color: "text.primary", fontSize: NAV_FS.label, fontWeight: NAV_FW.semi, lineHeight: 1.3 }}>
                    {target.label}
                  </Typography>
                  <Typography noWrap sx={{ color: "text.secondary", fontSize: NAV_FS.caption, lineHeight: 1.3 }}>
                    {target.subtitle}
                  </Typography>
                </Box>
                {isCurrent ? (
                  <Box sx={{ alignItems: "center", bgcolor: NAV_PRIMARY, borderRadius: "50%", color: NAV_ON_PRIMARY, display: "flex", flexShrink: 0, height: 20, justifyContent: "center", width: 20 }}>
                    <CheckRoundedIcon aria-label="Đang chọn" sx={{ fontSize: NAV_ICON_SIZE - 6 }} />
                  </Box>
                ) : null}
              </MenuItem>
            );
          })}
        </Menu>
      ) : null}
    </Box>
  );
}
