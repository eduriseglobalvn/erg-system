import Box from "@mui/material/Box";

import { ErgDialog } from "@/components/erg-mui";
import type { MenuGroup } from "@/components/portal/ErgPortalLayout";
import { ErgSheetIdentity, ErgSheetSignOut, ErgSheetTileGroup, type ErgSheetTileItem } from "@/components/portal/erg-mobile-sheet-parts";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { radius } = ergEnterpriseTokens;

export interface AmsMenuSheetProps {
  account: { name: string; email: string; initials: string };
  menuGroups: MenuGroup[];
  onClose: () => void;
  onNavigate: (path: string) => void;
  onSignOut: () => void;
  open: boolean;
  roleLabel: string;
}

/** The dock's "Menu" tab: identity, every menu entry the role may open as tiles, sign out. */
export function AmsMenuSheet({ account, menuGroups, onClose, onNavigate, onSignOut, open, roleLabel }: AmsMenuSheetProps) {
  const go = (path: string) => {
    onClose();
    onNavigate(path);
  };
  return (
    <ErgDialog fullScreen onClose={onClose} open={open} sx={{ "& .MuiDialog-paper": { borderRadius: `${radius.shell}px ${radius.shell}px 0 0` } }} title="Menu và tài khoản">
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.75 }}>
        <ErgSheetIdentity badges={[roleLabel]} email={account.email} initials={account.initials} name={account.name} primaryAvatar />
        {menuGroups.map((group) => {
          const items: ErgSheetTileItem[] = group.items.flatMap((entry) => (entry.path ? [{ icon: entry.icon, label: entry.label, path: entry.path }] : []));
          return <ErgSheetTileGroup items={items} key={group.label || "main"} label={group.label || "Tổng quan"} onNavigate={go} />;
        })}
        <ErgSheetSignOut onSignOut={() => { onClose(); onSignOut(); }} />
      </Box>
    </ErgDialog>
  );
}
