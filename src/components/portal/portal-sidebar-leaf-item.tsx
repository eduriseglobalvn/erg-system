import Box from "@mui/material/Box";
import ListItemButton from "@mui/material/ListItemButton";
import type { MenuItem } from "./ErgPortalLayout";
import { NavBadge, NavIcon, NavLabel } from "./portal-sidebar-parts";
import { NAV_CHILD_HEIGHT, NAV_ITEM_HEIGHT, navRowSx } from "./portal-sidebar-styles";
import { pathMatches } from "./portal-sidebar-utils";

interface SidebarLeafItemProps {
  item: MenuItem;
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function SidebarLeafItem({ item, currentPath, onNavigate }: SidebarLeafItemProps) {
  const isActive = pathMatches(item.path, currentPath, true);

  return (
    <Box component="li" className="erg-nav-node" sx={{ display: "flex", listStyle: "none", position: "relative", width: "100%" }}>
      <ListItemButton
        aria-current={isActive ? "page" : undefined}
        disableRipple
        onClick={() => item.path && onNavigate(item.path)}
        sx={{ ...navRowSx(isActive, { height: item.tone ? NAV_CHILD_HEIGHT : NAV_ITEM_HEIGHT }), gap: "12px" }}
      >
        <NavIcon active={isActive} item={item} />
        <NavLabel>{item.label}</NavLabel>
        {item.badge ? <NavBadge active={isActive}>{item.badge}</NavBadge> : null}
      </ListItemButton>
    </Box>
  );
}
