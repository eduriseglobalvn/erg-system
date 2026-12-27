import { isValidElement, type ReactNode } from "react";
import Box from "@mui/material/Box";
import type { MenuItem } from "./ErgPortalLayout";
import { SeasonGlyph } from "@/components/seasonal/use-staff-season-icons";
import { NoelIcon } from "@/components/seasonal/noel-icons";
import { ErgPortalReportIcon } from "./portal-sidebar-report-icon";
import { NAV_FS, NAV_FW, NAV_ICON_SIZE, NAV_ICON_TILE, NAV_ON_PRIMARY, NAV_PRIMARY, NAV_TONES, type NavTone } from "./portal-sidebar-styles";
import { isReportMenu } from "./portal-sidebar-utils";

const isSeasonal = (icon: ReactNode) => isValidElement(icon) && (icon.type === NoelIcon || icon.type === SeasonGlyph);

export function menuItemIcon(item: MenuItem) {
  return isReportMenu(item.label) && !isSeasonal(item.icon) ? <ErgPortalReportIcon /> : item.icon;
}

/** Icon of a row: on a tinted square when the item has a tone (`plain`: the tone's colour only, for rows inside a section). The season's drawings carry their own colours, so they stand without the square. */
export function NavIcon({ active, item, plain = false, tone = item.tone }: { active: boolean; item: MenuItem; plain?: boolean; tone?: NavTone }) {
  const icon = tone ? item.icon : menuItemIcon(item);
  if (!icon) return null;
  const colors = tone && !isSeasonal(icon) ? NAV_TONES[tone] : null;
  return (
    <Box
      sx={{
        alignItems: "center",
        display: "flex",
        flexShrink: 0,
        justifyContent: "center",
        ...(tone ? { height: NAV_ICON_TILE, width: NAV_ICON_TILE } : {}),
        ...(colors && plain ? { color: active ? "inherit" : colors.border } : {}),
        ...(colors && !plain ? { bgcolor: active ? NAV_ON_PRIMARY : colors.background, borderRadius: "7px", color: colors.border } : {}),
        "& .MuiSvgIcon-root": { fontSize: colors ? NAV_ICON_SIZE - 3 : NAV_ICON_SIZE },
      }}
    >
      {icon}
    </Box>
  );
}

/** Solid primary pill (white on an active gradient row). */
export function NavBadge({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <Box
      className={active ? undefined : "erg-nav-badge"}
      component="span"
      sx={{
        alignItems: "center",
        bgcolor: active ? NAV_ON_PRIMARY : NAV_PRIMARY,
        borderRadius: "11px",
        color: active ? NAV_PRIMARY : NAV_ON_PRIMARY,
        display: "inline-flex",
        flexShrink: 0,
        fontSize: NAV_FS.caption,
        fontWeight: NAV_FW.semi,
        height: 22,
        justifyContent: "center",
        lineHeight: 1,
        minWidth: 22,
        ml: "auto",
        px: "7px",
      }}
    >
      {children}
    </Box>
  );
}

/** Label with the 14/500 sidebar type style and ellipsis. */
export function NavLabel({ children, strong = false }: { children: ReactNode; strong?: boolean }) {
  return (
    <Box
      component="span"
      sx={{
        color: "inherit",
        flex: "0 1 auto",
        fontSize: NAV_FS.label,
        fontWeight: strong ? NAV_FW.semi : NAV_FW.medium,
        lineHeight: "20px",
        minWidth: 0,
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </Box>
  );
}
