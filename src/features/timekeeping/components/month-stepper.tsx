import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { monthLabel, shiftPeriod } from "./my-timesheet/timesheet-summary";

const arrow = { color: t.color.textSecondary, height: { xs: 44, md: t.size.controlMd }, width: { xs: 44, md: t.size.controlMd }, "&.Mui-disabled": { opacity: 0.4 } } as const;

/** «‹ Tháng 01/2027 ›» in one bordered control; the current month is the last one. */
export function MonthStepper({ currentPeriod, onPeriod, period }: { currentPeriod: string; onPeriod: (period: string) => void; period: string }) {
  return (
    <Box sx={{ alignItems: "center", bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.control}px`, display: "flex", overflow: "hidden" }}>
      <ButtonBase aria-label="Tháng trước" onClick={() => onPeriod(shiftPeriod(period, -1))} sx={arrow}><ChevronLeftIcon /></ButtonBase>
      <Box component="span" sx={{ flex: 1, fontVariantNumeric: "tabular-nums", px: 1, textAlign: "center", whiteSpace: "nowrap", typography: "subtitle2" }}>{monthLabel(period)}</Box>
      <ButtonBase aria-label="Tháng sau" disabled={period >= currentPeriod} onClick={() => onPeriod(shiftPeriod(period, 1))} sx={arrow}><ChevronRightIcon /></ButtonBase>
    </Box>
  );
}
