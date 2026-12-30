import GlobalStyles from "@mui/material/GlobalStyles";
import { ThemeProvider, useTheme, type Theme } from "@mui/material/styles";
import { createElement, useCallback, useMemo, type ComponentType, type ReactNode } from "react";
import type { SvgIconProps } from "@mui/material/SvgIcon";

import type { MenuGroup } from "@/components/portal/ErgPortalLayout";
import { activeStaffTheme } from "@/domain/seasonal/new-year-theme";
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

// The sidebar is on screen before any effect runs: ask for its chrome at once so it does not flash the default look.
void loadPart("chrome", activeStaffTheme());

/** The season's staff chrome (menu icons and colours) for this page, or null for the default one. Only /admin and /teacher are decorated. */
export function useStaffSeasonIcons(pathname = window.location.pathname) {
  const noel = useNoelStaff(pathname);
  const chrome = usePart("chrome", activeStaffTheme);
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
      mobileIcon: glyph,
      withIcons: (groups: MenuGroup[]) => swapIcons(groups, glyph),
    };
  }, [chrome, time]);
  if (noel) return NOEL;
  return isStaffPath(pathname) ? season : null;
}

/** Around a staff shell: the season's text colours for the pages inside (dialogs too). Always mounted, so nothing remounts. */
export function SeasonPageTheme({ children, text }: { children: ReactNode; text?: { error: string; ground: string; secondary: string } }) {
  const filled = useTheme().palette.error.main;
  const patch = useCallback((outer: Theme): Theme => text
    ? { ...outer, palette: { ...outer.palette, background: { ...outer.palette.background, default: text.ground }, error: { ...outer.palette.error, main: text.error }, text: { ...outer.palette.text, secondary: text.secondary } } }
    : outer, [text]);
  // The deeper red is for words; a filled danger button keeps the theme's own.
  return createElement(ThemeProvider, { theme: patch, children: text
    ? [createElement(GlobalStyles, { key: "filled", styles: { ".MuiButton-contained.MuiButton-colorError": { "--variant-containedBg": filled, backgroundColor: filled } } }), children]
    : children });
}
