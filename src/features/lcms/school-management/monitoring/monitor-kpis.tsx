import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";

import type { Change } from "@/features/lcms/school-management/monitoring/monitor-model";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type MonitorKpi = { change?: Change | null; label: string; note?: string; value: string };

export const changeColor = (change: Change) => (change.good === null ? "text.secondary" : change.good ? "success.dark" : "error.dark");

/** Six figures of the last full week in one ruled strip, each with its step from the week before. */
export function MonitorKpis({ items }: { items: ReadonlyArray<MonitorKpi> }) {
  return (
    <Paper aria-label="Chỉ số tuần gần nhất" component="section" variant="outlined" sx={{ overflow: "hidden" }}>
      <Box component="dl" sx={{ bgcolor: t.color.divider, display: "grid", gap: "1px", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(3, minmax(0, 1fr))" }, m: 0, "@media (min-width: 1360px)": { gridTemplateColumns: "repeat(6, minmax(0, 1fr))" } }}>
        {items.map((item) => (
          <Box key={item.label} sx={{ bgcolor: "background.paper", display: "flex", flexDirection: "column", gap: 0.25, px: { xs: 1.75, sm: 2.25 }, py: { xs: 1.5, sm: 2 } }}>
            <Box component="dt" sx={{ color: "text.secondary", ...t.type.small }}>{item.label}</Box>
            <Box component="dd" sx={{ fontVariantNumeric: "tabular-nums", m: 0, ...t.type.stat }}>{item.value}</Box>
            <Box component="dd" sx={{ color: "text.secondary", m: 0, minHeight: "1.45em", ...t.type.note }}>
              {item.note}{" "}
              {item.change ? <Box component="strong" sx={{ color: changeColor(item.change), fontWeight: "fontWeightMedium", whiteSpace: "nowrap" }} title="So với tuần trước">{item.change.text}</Box> : null}
            </Box>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}
