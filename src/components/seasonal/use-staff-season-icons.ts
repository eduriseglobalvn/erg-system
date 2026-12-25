import { createElement, useMemo, type ComponentType } from "react";
import type { SvgIconProps } from "@mui/material/SvgIcon";

import type { MenuGroup } from "@/components/portal/ErgPortalLayout";
import { isStaffPath } from "@/domain/seasonal/noel-season";
import { noelDockSx, noelSidebarSx, noelTileSx } from "@/themes/erg-seasonal-noel-sidebar";

import { loadPart, usePart } from "./new-year/pack";
import { NEW_YEAR_LABELS } from "./new-year/shared/icon-labels";
import { NoelSnowLedge } from "./noel-decor";
import { noelMobileIcon, swapIcons, withNoelIcons } from "./noel-menu-icons";
import { useNoelStaff } from "./use-noel-staff";
import { useNoelTime } from "./use-noel-time";

const NOEL = { mobileIcon: noelMobileIcon, withIcons: withNoelIcons, sidebarSx: noelSidebarSx, dockSx: noelDockSx, tileSx: noelTileSx, Top: NoelSnowLedge, Foot: undefined };

/** A Tet drawing in a menu row; its own component so the sidebar can tell it from a default icon. */
export function SeasonGlyph({ as, ...props }: SvgIconProps & { as: ComponentType<SvgIconProps> }) {
  return createElement(as, props);
}

/** Dock tabs whose label means something else than in the menus. */
const IN_DOCK: Record<string, string> = { "Hôm nay": "Trang chủ" };

// The sidebar is on screen before any effect runs: ask for its chrome at once so it does not flash the default look.
void loadPart("chrome");

/** The season's staff chrome (menu icons and colours) for this page, or null for the default one. Only /admin and /teacher are decorated. */
export function useStaffSeasonIcons(pathname = window.location.pathname) {
  const noel = useNoelStaff(pathname);
  const chrome = usePart("chrome");
  const time = useNoelTime();
  // Stable between renders: the sidebar memoises its menu on it.
  const season = useMemo(() => {
    if (!chrome) return null;
    const glyph = (label: string) => {
      const as = chrome.icons[NEW_YEAR_LABELS[label]!];
      return as ? createElement(SeasonGlyph, { as }) : undefined;
    };
    return {
      ...chrome.staff(time),
      mobileIcon: (label: string, dock = false) => glyph((dock ? IN_DOCK[label] : undefined) ?? label),
      withIcons: (groups: MenuGroup[]) => swapIcons(groups, glyph),
    };
  }, [chrome, time]);
  if (noel) return NOEL;
  return isStaffPath(pathname) ? season : null;
}
