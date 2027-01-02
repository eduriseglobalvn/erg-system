import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens as t, ergTrackBg } from "@/themes/erg-enterprise-tokens";
import type { MonthView } from "../api/timekeeping-types";
import { unitsVi } from "./my-timesheet/timesheet-summary";

/** «9,5 / 23,5 công» with a thin bar of how much of the month's standard is reached. */
export function MonthProgress({ month }: { month: MonthView }) {
  const standard = month.standardUnits ?? 0;
  const percent = standard > 0 ? Math.min(100, ((month.actualUnits ?? 0) / standard) * 100) : 0;
  return (
    <Box sx={{ display: "grid", gap: 1 }}>
      <Box sx={{ alignItems: "baseline", display: "flex", fontVariantNumeric: "tabular-nums", gap: 0.75 }}>
        <Box component="span" sx={t.type.stat}>{unitsVi(month.actualUnits)}</Box>
        <Typography color="text.secondary" component="span" variant="body2">{`/ ${unitsVi(standard)} công`}</Typography>
      </Box>
      <Box aria-hidden sx={{ bgcolor: ergTrackBg, borderRadius: `${t.radius.chip}px`, height: 6, overflow: "hidden" }}>
        <Box sx={{ bgcolor: "primary.main", borderRadius: "inherit", height: "100%", width: `${percent}%` }} />
      </Box>
    </Box>
  );
}

export type Fact = { label: string; value: string; warn?: boolean };

/** Label and value pairs: columns with the value on top while narrow, plain rows in the 320px side column. */
export function FactList({ facts }: { facts: readonly Fact[] }) {
  return (
    <Box component="dl" sx={{ display: "grid", gap: { xs: 1, lg: 0 }, gridTemplateColumns: { xs: `repeat(${facts.length}, minmax(0, 1fr))`, lg: "minmax(0, 1fr)" }, m: 0 }}>
      {facts.map((fact) => (
        <Box key={fact.label} sx={{ alignItems: { lg: "baseline" }, borderColor: "divider", borderStyle: "solid", borderWidth: 0, borderTopWidth: { lg: "1px" }, display: "flex", flexDirection: { xs: "column-reverse", lg: "row" }, justifyContent: { xs: "flex-end", lg: "space-between" }, minWidth: 0, py: { lg: 1.25 } }}>
          <Typography color="text.secondary" component="dt" sx={{ typography: { xs: "caption", lg: "body2" } }}>{fact.label}</Typography>
          <Typography component="dd" sx={{ color: fact.warn ? t.statusTint.warning.color : "text.primary", fontVariantNumeric: "tabular-nums", m: 0 }} variant="subtitle2">{fact.value}</Typography>
        </Box>
      ))}
    </Box>
  );
}
