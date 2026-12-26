import { createElement } from "react";
import type { MenuGroup, MenuItem } from "@/components/portal/ErgPortalLayout";
import AccountTreeRoundedIcon from "@mui/icons-material/AccountTreeRounded";
import AssignmentRoundedIcon from "@mui/icons-material/AssignmentRounded";
import FolderRoundedIcon from "@mui/icons-material/FolderRounded";

import { ADMIN_CONTENT_MENU_SECTIONS } from "./admin-content-route";
import { RESOURCES_ENABLED } from "@/components/learning-resources/learning-resource-workspace-labels";
import { ADMIN_BASE_MENU_GROUPS } from "@/features/lcms/admin-menu";
import { adminPath } from "@/platform/workspaces/workspace-paths";

const SECTION_ICONS = { "quiz-bank": AssignmentRoundedIcon, resources: FolderRoundedIcon, structure: AccountTreeRoundedIcon } as const;

/** Authoring screens, listed first under "Học tập". "Tài nguyên" is left out until it opens: the route stays and shows its placeholder. */
const contentMenuItems: MenuItem[] = ADMIN_CONTENT_MENU_SECTIONS.filter((section) => RESOURCES_ENABLED || section.key !== "resources").map((section) => ({
  id: section.key,
  label: section.label,
  icon: createElement(SECTION_ICONS[section.key]),
  path: section.canonicalPath,
  description: `Quản lý ${section.label.toLocaleLowerCase("vi-VN")} trong Admin.`,
  variant: section.variant,
}));

function withAdminPaths(item: MenuItem): MenuItem {
  const children = item.id === "admin-learning" ? [...contentMenuItems, ...(item.children ?? [])] : item.children;
  return {
    ...item,
    ...(item.path && !item.path.startsWith("/admin/") ? { path: adminPath(item.path) } : {}),
    ...(children ? { children: children.map(withAdminPaths) } : {}),
  };
}

export const ADMIN_MENU_GROUPS: MenuGroup[] = ADMIN_BASE_MENU_GROUPS.map((group) => ({ ...group, items: group.items.map(withAdminPaths) }));
