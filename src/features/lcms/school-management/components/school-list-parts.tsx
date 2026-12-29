import MoreHorizRoundedIcon from "@mui/icons-material/MoreHorizRounded";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { type ReactNode, useState } from "react";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** Tables of the "Trường & lớp" screens: no frame and no header band, rows split by a hairline, text on the page's left edge. */
export const schoolListTableSx = {
  fontVariantNumeric: "tabular-nums",
  "& .MuiTableCell-root": { borderBottomColor: t.color.divider, px: 1.5, py: 1.125 },
  "& .MuiTableCell-head": { bgcolor: "background.paper", borderBottomColor: t.color.border, py: 1, whiteSpace: "nowrap" },
  "& .MuiTableRow-root > .MuiTableCell-root:first-of-type": { pl: 0 },
  "& .MuiTableRow-root > .MuiTableCell-root:last-of-type": { pr: 0 },
} as const;

/** Columns that move into the second line of the first cell on a phone. */
export const fromSmSx = { display: { xs: "none", sm: "table-cell" } } as const;
export const phoneLineSx = { color: "text.secondary", display: { sm: "none" }, typography: "caption" } as const;

export type SchoolStatusTone = "success" | "warning" | "info" | "neutral";

/** Status as a dot and plain words; only a state that needs someone's attention is written in the primary ink. */
export function SchoolStatusText({ children, tone }: { children: ReactNode; tone: SchoolStatusTone }) {
  const urgent = tone === "warning" || tone === "info";
  return (
    <Box component="span" sx={{ alignItems: "center", color: urgent ? "text.primary" : "text.secondary", display: "inline-flex", gap: 0.875, whiteSpace: "nowrap" }}>
      <Box aria-hidden component="span" sx={{ bgcolor: t.statusTint[tone].dot, borderRadius: "50%", flexShrink: 0, height: 7, width: 7 }} />
      {children}
    </Box>
  );
}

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
