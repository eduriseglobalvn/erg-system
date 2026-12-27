import { useId, useState } from "react";
import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import type { MenuItem } from "./ErgPortalLayout";
import { NavBadge, NavIcon, NavLabel } from "./portal-sidebar-parts";
import { NAV_BORDER, NAV_CHILD_HEIGHT, NAV_CHILD_ICON_SIZE, NAV_EASE, NAV_SUB_HEIGHT, navRowSx, REDUCED_MOTION } from "./portal-sidebar-styles";
import { isChildBranchActive, pathMatches, readOpenSections, rememberSection } from "./portal-sidebar-utils";

interface SidebarBranchItemProps {
  item: MenuItem;
  currentPath: string;
  onNavigate: (path: string) => void;
}

/** A section of the menu: one row that unfolds into its screens. It starts folded, except the one holding the open page; what the user opens is remembered. */
export function SidebarBranchItem({ item, currentPath, onNavigate }: SidebarBranchItemProps) {
  const sectionId = item.id ?? item.label;
  const childActive = isChildBranchActive(item, currentPath);
  const [open, setOpen] = useState(() => childActive || readOpenSections().includes(sectionId));
  const disclosureId = useId();
  const [wasActive, setWasActive] = useState(childActive);
  if (wasActive !== childActive) {
    setWasActive(childActive);
    if (childActive) setOpen(true);
  }

  function toggle() {
    setOpen(!open);
    rememberSection(sectionId, !open);
  }

  return (
    <Box component="li" className="erg-nav-node" sx={{ listStyle: "none", width: "100%" }}>
      <ListItemButton
        aria-controls={disclosureId}
        aria-expanded={open}
        disableRipple
        onClick={toggle}
        sx={{ ...navRowSx(false, { height: item.tone ? NAV_CHILD_HEIGHT : undefined, open: childActive }), gap: "12px" }}
      >
        <NavIcon active={false} item={item} />
        <NavLabel strong={childActive}>{item.label}</NavLabel>
        <KeyboardArrowDownRoundedIcon
          sx={{ flexShrink: 0, fontSize: NAV_CHILD_ICON_SIZE + 2, ml: "auto", opacity: 0.6, transform: open ? "rotate(180deg)" : "none", transition: `transform ${NAV_EASE}`, ...REDUCED_MOTION }}
        />
      </ListItemButton>
      <Box
        aria-hidden={!open}
        id={disclosureId}
        inert={!open}
        sx={{ display: "grid", gridTemplateRows: open ? "1fr" : "0fr", transition: `grid-template-rows ${NAV_EASE}`, ...REDUCED_MOTION }}
      >
        <Box sx={{ minHeight: 0, overflow: open ? "visible" : "hidden" }}>
          <List disablePadding sx={{ borderLeft: `1px solid ${NAV_BORDER}`, display: "flex", flexDirection: "column", gap: "1px", m: "2px 0 4px 23px", pl: "8px" }}>
            {item.children!.map((child, index) => {
              const active = pathMatches(child.path, currentPath, false);
              return (
                <Box key={child.id ?? child.path ?? `${item.label}-${index}`} component="li" sx={{ display: "flex", listStyle: "none", width: "100%" }}>
                  <ListItemButton
                    aria-current={active ? "page" : undefined}
                    disableRipple
                    onClick={() => child.path && onNavigate(child.path)}
                    sx={{ ...navRowSx(active, { height: NAV_SUB_HEIGHT }), gap: "10px", px: "8px" }}
                  >
                    <NavIcon active={active} item={child} plain tone={child.tone ?? item.tone} />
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
