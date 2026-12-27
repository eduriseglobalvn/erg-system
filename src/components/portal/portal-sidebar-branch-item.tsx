import { useId, useState } from "react";
import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import type { MenuItem } from "./ErgPortalLayout";
import { NavBadge, NavIcon, NavLabel } from "./portal-sidebar-parts";
import { NAV_CHILD_HEIGHT, NAV_CHILD_ICON_SIZE, NAV_EASE, NAV_FS, NAV_FW, navRowSx, REDUCED_MOTION } from "./portal-sidebar-styles";
import { isChildBranchActive, pathMatches, readClosedSections, rememberSection } from "./portal-sidebar-utils";

interface SidebarBranchItemProps {
  item: MenuItem;
  currentPath: string;
  onNavigate: (path: string) => void;
}

/** A section of the menu: a small heading over its screens, all in view. Closing one is remembered; opening one of its pages opens it again. */
export function SidebarBranchItem({ item, currentPath, onNavigate }: SidebarBranchItemProps) {
  const sectionId = item.id ?? item.label;
  const childActive = isChildBranchActive(item, currentPath);
  const [closed, setClosed] = useState(() => !childActive && readClosedSections().includes(sectionId));
  const disclosureId = useId();
  const [wasActive, setWasActive] = useState(childActive);
  if (wasActive !== childActive) {
    setWasActive(childActive);
    if (childActive) setClosed(false);
  }

  function toggle() {
    setClosed(!closed);
    rememberSection(sectionId, !closed);
  }

  return (
    <Box component="li" className="erg-nav-node" sx={{ listStyle: "none", pt: 1, width: "100%" }}>
      <ListItemButton aria-controls={disclosureId} aria-expanded={!closed} disableRipple onClick={toggle} sx={{ ...navRowSx(false, { height: 28 }), color: "text.secondary" }}>
        <Box component="span" sx={{ fontSize: NAV_FS.caption, fontWeight: NAV_FW.semi, lineHeight: "20px" }}>{item.label}</Box>
        <KeyboardArrowDownRoundedIcon
          sx={{ flexShrink: 0, fontSize: NAV_CHILD_ICON_SIZE, ml: "auto", transform: closed ? "none" : "rotate(180deg)", transition: `transform ${NAV_EASE}`, ...REDUCED_MOTION }}
        />
      </ListItemButton>
      <Box
        aria-hidden={closed}
        id={disclosureId}
        inert={closed}
        sx={{ display: "grid", gridTemplateRows: closed ? "0fr" : "1fr", transition: `grid-template-rows ${NAV_EASE}`, ...REDUCED_MOTION }}
      >
        <Box sx={{ minHeight: 0, overflow: closed ? "hidden" : "visible" }}>
          <List disablePadding sx={{ display: "flex", flexDirection: "column", gap: "2px", m: 0 }}>
            {item.children!.map((child, index) => {
              const active = pathMatches(child.path, currentPath, false);
              return (
                <Box key={child.id ?? child.path ?? `${item.label}-${index}`} component="li" sx={{ display: "flex", listStyle: "none", width: "100%" }}>
                  <ListItemButton
                    aria-current={active ? "page" : undefined}
                    disableRipple
                    onClick={() => child.path && onNavigate(child.path)}
                    sx={{ ...navRowSx(active, { height: NAV_CHILD_HEIGHT }), gap: "12px" }}
                  >
                    <NavIcon active={active} item={child} tone={child.tone ?? item.tone} />
                    <NavLabel>{child.label}</NavLabel>
                    {child.badge ? <NavBadge active={active}>{child.badge}</NavBadge> : null}
                  </ListItemButton>
                </Box>
              );
            })}
          </List>
        </Box>
      </Box>
    </Box>
  );
}
