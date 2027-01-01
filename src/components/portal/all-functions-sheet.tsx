import { useMemo, useState, type ReactNode } from "react";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Box from "@mui/material/Box";
import InputAdornment from "@mui/material/InputAdornment";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";

import { foldSearchText } from "@/domain/formatters/search-text";
import { ErgDialog, ErgTextField } from "@/components/erg-mui";
import { useStaffSeasonIcons } from "@/components/seasonal/use-staff-season-icons";
import type { MenuGroup, MenuItem } from "@/components/portal/ErgPortalLayout";
import {
  ErgSheetIdentity,
  ErgSheetSignOut,
  ErgSheetTileGroup,
  ErgWorkspaceSwitch,
  type ErgSheetTileItem,
  type ErgWorkspaceOption,
} from "@/components/portal/erg-mobile-sheet-parts";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { nameInitials } from "@/domain/formatters/format-initials";

const { radius, size } = ergEnterpriseTokens;

type Section = { label: string; items: ErgSheetTileItem[] };

/** Leaves under an item, each carrying the nearest icon above it. */
function leaves(item: MenuItem, icon: ReactNode): ErgSheetTileItem[] {
  const ownIcon = item.icon ?? icon;
  if (!item.children?.length) {
    if (!item.path) return [];
    // Menu badges are counts ("7") or labels ("beta"); labels render as a tag under the tile name.
    const count = item.badge && /^\d+$/.test(item.badge) ? item.badge : undefined;
    return [{ badge: count, icon: ownIcon, label: item.label, path: item.path, tag: count ? undefined : item.badge }];
  }
  return item.children.flatMap((child) => leaves(child, ownIcon));
}

/** Top-level leaves group under their menu group ("Tổng quan" when unnamed); each branch becomes its own section. */
export function toSections(groups: MenuGroup[]): Section[] {
  const sections: Section[] = [];
  const add = (label: string, items: ErgSheetTileItem[]) => {
    if (!items.length) return;
    const existing = sections.find((section) => section.label === label);
    if (existing) existing.items.push(...items);
    else sections.push({ items, label });
  };
  for (const group of groups) {
    add(group.label || "Tổng quan", group.items.filter((item) => !item.children?.length).flatMap((item) => leaves(item, null)));
    for (const item of group.items.filter((entry) => entry.children?.length)) add(item.label, leaves(item, null));
  }
  return sections;
}

function searchSections(sections: Section[], query: string): Section[] {
  if (!query) return sections;
  return sections.flatMap((section) => {
    if (foldSearchText(section.label).includes(query)) return [section];
    const items = section.items.filter((item) => foldSearchText(item.label).includes(query));
    return items.length ? [{ ...section, items }] : [];
  });
}

/** Design N5 "Tất cả chức năng" of any workspace: identity, search, tile sections, workspace switch and sign out. `menuGroups` holds only what the user may open. */
export function AllFunctionsSheet({
  account,
  dockPaths,
  menuGroups,
  onClose,
  onNavigate,
  onSignOut,
  open,
  workspaces = [],
}: {
  /** badge: the workspace shown under the name. */
  account?: { badge: string; email: string; name: string };
  /** Opened from the dock: screens the dock already opens are left out until someone searches. */
  dockPaths?: readonly string[];
  menuGroups: MenuGroup[];
  onClose: () => void;
  onNavigate: (path: string) => void;
  onSignOut?: () => void;
  open: boolean;
  workspaces?: ErgWorkspaceOption[];
}) {
  const [search, setSearch] = useState("");
  // Phone: full-screen sheet from the dock. Wider screens: a dialog opened by Ctrl/⌘+K, typing starts at once.
  const isPhone = useMediaQuery("(max-width:899px)");
  const season = useStaffSeasonIcons();
  // The dock's width, tablets included (ErgPortalLayout): the season dresses the dialog wherever the dock shows.
  const docked = useMediaQuery("(max-width:1279px)");
  const sections = useMemo(() => toSections(menuGroups), [menuGroups]);
  const visible = useMemo(() => {
    const query = foldSearchText(search);
    if (query || !dockPaths) return searchSections(sections, query);
    return sections.map((section) => ({ ...section, items: section.items.filter((item) => !dockPaths.includes(item.path)) }));
  }, [dockPaths, sections, search]);

  function close() {
    setSearch("");
    onClose();
  }

  function go(path: string) {
    close();
    onNavigate(path);
  }

  return (
    <ErgDialog
      fullScreen={isPhone}
      onClose={close}
      open={open}
      sx={{ "& .MuiDialog-paper": { ...(isPhone ? { borderRadius: `${radius.shell}px ${radius.shell}px 0 0` } : null), ...(docked ? (season?.menuSx as object | undefined) : undefined) } }}
      title="Tất cả chức năng"
    >
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.75 }}>
        {account ? (
          <ErgSheetIdentity badges={[account.badge]} email={account.email} initials={initials(account.name)} name={account.name} primaryAvatar />
        ) : null}
        <ErgTextField
          autoFocus={!isPhone}
          compact
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Tìm chức năng, ví dụ “duyệt đơn”"
          slotProps={{
            htmlInput: { "aria-label": "Tìm chức năng" },
            input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon sx={{ color: "text.secondary", fontSize: size.iconMd }} /></InputAdornment> },
          }}
          type="search"
          value={search}
        />
        {visible.length === 0 ? (
          <Typography color="text.secondary" data-erg-sheet="empty" variant="body2">Không tìm thấy chức năng phù hợp.</Typography>
        ) : null}
        {visible.map((section) => <ErgSheetTileGroup items={section.items} key={section.label} label={section.label} onNavigate={go} />)}
        <ErgWorkspaceSwitch onNavigate={go} options={workspaces} />
        {onSignOut ? <ErgSheetSignOut onSignOut={() => { close(); onSignOut(); }} /> : null}
      </Box>
    </ErgDialog>
  );
}

function initials(name: string) {
  return nameInitials(name) || "A";
}
