import MoreHorizRoundedIcon from "@mui/icons-material/MoreHorizRounded";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { useState } from "react";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type SchoolStatusTone = "success" | "warning" | "info" | "neutral";

/** A thin bar beside its figure: `value` as a share of `max`. */
export function SchoolBar({ max, value, width = 72 }: { max: number; value: number; width?: number }) {
  return (
    <Box aria-hidden component="span" sx={{ bgcolor: t.color.divider, borderRadius: `${t.radius.chip}px`, display: "inline-block", flexShrink: 0, height: 6, overflow: "hidden", width }}>
      <Box component="span" sx={{ bgcolor: "primary.main", display: "block", height: "100%", width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} />
    </Box>
  );
}

export type SchoolRowAction = { danger?: boolean; label: string; onClick: () => void };

export function SchoolRowMenu({ actions, label }: { actions: SchoolRowAction[]; label: string }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  if (!actions.length) return null;
  return (
    // The menu sits in a clickable row: neither opening it nor picking from it may also open the row.
    <Box component="span" onClick={(event) => event.stopPropagation()}>
      <IconButton aria-haspopup="menu" aria-label={label} onClick={(event) => setAnchor(event.currentTarget)} size="small"><MoreHorizRoundedIcon fontSize="small" /></IconButton>
      <Menu anchorEl={anchor} onClose={() => setAnchor(null)} open={Boolean(anchor)}>
        {actions.map((action) => (
          <MenuItem key={action.label} onClick={() => { setAnchor(null); action.onClick(); }} sx={action.danger ? { color: "error.main" } : undefined}>{action.label}</MenuItem>
        ))}
      </Menu>
    </Box>
  );
}
