import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { type Page } from "@/features/lcms/school-management/components/use-page";
import { type QualityLevel, QUALITY_META } from "@/features/lcms/school-management/monitoring/monitor-model";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** White card of the "Trường & lớp" screens: a title line, then whatever it holds. */
export function SchoolPanel({ action, children, grow, label, title }: {
  action?: ReactNode;
  children: ReactNode;
  /** Share of the row and the width below which the card takes a line of its own. */
  grow?: string;
  /** Names the card when it has no visible title. */
  label?: string;
  title?: ReactNode;
}) {
  return (
    <Paper aria-label={label} component="section" variant="outlined" sx={{ display: "flex", flex: grow, flexDirection: "column", gap: 1.75, minWidth: 0, p: { xs: 2, sm: 2.5 } }}>
      {title || action ? (
        <Box sx={{ alignItems: "center", columnGap: 2, display: "flex", flexWrap: "wrap", justifyContent: "space-between", rowGap: 1 }}>
          {title ? <Typography component="h2" variant="h5">{title}</Typography> : null}
          {action}
        </Box>
      ) : null}
      {children}
    </Paper>
  );
}

/** Cards side by side; one that would get too narrow drops to the next line. */
export function SchoolPanelRow({ children }: { children: ReactNode }) {
  return <Box sx={{ alignItems: "stretch", display: "flex", flexWrap: "wrap", gap: 2 }}>{children}</Box>;
}
export const WIDE = "2 1 min(560px, 100%)";
export const NARROW = "1 1 min(360px, 100%)";
export const HALF = "1 1 min(440px, 100%)";

/** Short exclusive choice on a grey track. */
export function Segments<V extends number | string>({ label, onChange, options, value }: {
  label: string;
  onChange: (value: V) => void;
  options: ReadonlyArray<readonly [V, string]>;
  value: V;
}) {
  return (
    <ToggleButtonGroup
      aria-label={label}
      data-erg-track
      exclusive
      onChange={(_, next: V | null) => { if (next !== null) onChange(next); }}
      size="small"
      value={value}
      sx={{
        bgcolor: `var(--erg-color-track, ${t.color.divider})`,
        borderRadius: `${t.radius.control}px`,
        flexShrink: 0,
        gap: "2px",
        maxWidth: "100%",
        overflowX: "auto",
        p: "3px",
        "& .MuiToggleButton-root": {
          border: 0,
          borderRadius: `${t.radius.sm}px !important`,
          color: t.color.textSecondary,
          ml: "0 !important",
          px: 1.5,
          py: 0,
          minHeight: { xs: 40, sm: t.size.controlSm },
          textTransform: "none",
          whiteSpace: "nowrap",
          ...t.type.smallStrong,
        },
        "& .MuiToggleButton-root.Mui-selected, & .MuiToggleButton-root.Mui-selected:hover": { bgcolor: "background.paper", boxShadow: t.shadow.xs, color: "text.primary" },
      }}
    >
      {options.map(([option, text]) => <ToggleButton key={option} value={option}>{text}</ToggleButton>)}
    </ToggleButtonGroup>
  );
}

export function LegendRow({ items }: { items: ReadonlyArray<readonly [color: string, label: string]> }) {
  return (
    <Box sx={{ color: "text.secondary", columnGap: 2, display: "flex", flexWrap: "wrap", rowGap: 0.75, ...t.type.small }}>
      {items.map(([color, label]) => (
        <Box component="span" key={label} sx={{ alignItems: "center", display: "inline-flex", gap: 0.875 }}>
          <Box aria-hidden component="span" sx={{ bgcolor: color, borderRadius: "3px", height: 10, width: 10 }} />
          {label}
        </Box>
      ))}
    </Box>
  );
}

const levelTint: Record<QualityLevel, { bg: string; color: string }> = {
  good: t.statusTint.success,
  fair: t.statusTint.info,
  review: t.statusTint.warning,
  none: t.statusTint.neutral,
};

export function QualityChip({ level }: { level: QualityLevel }) {
  const { color, label } = QUALITY_META[level];
  return (
    <Box component="span" sx={{ alignItems: "center", bgcolor: levelTint[level].bg, borderRadius: `${t.radius.chip}px`, color: levelTint[level].color, display: "inline-flex", gap: 0.75, px: 1.25, py: 0.375, whiteSpace: "nowrap", ...t.type.label }}>
      <Box aria-hidden component="span" sx={{ bgcolor: color, borderRadius: "50%", height: 7, width: 7 }} />
      {label}
    </Box>
  );
}

/** "11–20 / 100" with two arrows; nothing when everything fits on one page. */
export function SchoolPager({ page }: { page: Omit<Page<unknown>, "items"> }) {
  if (page.total <= page.size) return null;
  const first = page.index * page.size + 1;
  return (
    <Box sx={{ alignItems: "center", color: "text.secondary", display: "flex", gap: 0.5, justifyContent: "flex-end", ...t.type.small }}>
      <Box aria-live="polite" component="span" sx={{ fontVariantNumeric: "tabular-nums", mr: 0.5 }}>{first}–{Math.min(page.total, first + page.size - 1)} / {page.total}</Box>
      <IconButton aria-label="Trang trước" disabled={page.index === 0} onClick={() => page.setIndex(page.index - 1)} size="small"><ChevronLeftRoundedIcon /></IconButton>
      <IconButton aria-label="Trang sau" disabled={first + page.size > page.total} onClick={() => page.setIndex(page.index + 1)} size="small"><ChevronRightRoundedIcon /></IconButton>
    </Box>
  );
}

/** Tables inside a card: no frame, a hairline between rows, the text on the card's own edges. */
export const panelTableSx = {
  fontVariantNumeric: "tabular-nums",
  "& .MuiTableCell-root": { borderBottomColor: t.color.divider, px: 1.25, py: 1.25 },
  "& .MuiTableCell-head": { bgcolor: "transparent", borderBottomColor: t.color.border, color: "text.secondary", py: 1, whiteSpace: "nowrap", ...t.type.label },
  "& .MuiTableRow-root > .MuiTableCell-root:first-of-type": { pl: 0 },
  "& .MuiTableRow-root > .MuiTableCell-root:last-of-type": { pr: 0 },
  "& .MuiTableBody-root > .MuiTableRow-root:last-of-type > .MuiTableCell-root": { borderBottom: 0 },
} as const;
