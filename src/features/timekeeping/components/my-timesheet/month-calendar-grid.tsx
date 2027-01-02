import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import type { MonthDayView } from "../../api/timekeeping-types";
import { dayCodeFor, type DayCodeTone } from "../../model/day-codes";
import { dayMonth, monthGridCells } from "./timesheet-summary";

const HEADERS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const LEGEND: Array<{ tone: DayCodeTone; label: string }> = [
  { tone: "success", label: "Đủ công" },
  { tone: "warning", label: "Muộn / về sớm" },
  { tone: "info", label: "Nghỉ phép" },
  { tone: "error", label: "Thiếu chấm" },
];

type MonthCalendarGridProps = { period: string; days: readonly MonthDayView[]; onSelect: (date: string) => void; selected?: string };

/** G04 calendar: Monday-first, one button per day (name e.g. "14/10, Thiếu chấm"), its status as a dot, in words too on wide screens. */
export function MonthCalendarGrid({ period, days, onSelect, selected }: MonthCalendarGridProps) {
  const byDate = new Map(days.map((day) => [day.date, day]));
  return (
    <Box>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
        {HEADERS.map((header) => (
          <Typography color="text.secondary" key={header} sx={{ px: { md: 1.5 }, py: 1.25, textAlign: { xs: "center", md: "left" } }} variant="caption">{header}</Typography>
        ))}
        {monthGridCells(period, days).map((cell, index) => {
          if (!cell.date) return <Box key={`pad-${index}`} sx={{ borderTop: 1, borderColor: "divider" }} />;
          const day = byDate.get(cell.date);
          const code = cell.status ? dayCodeFor(cell.status, day?.leaveKind) : null;
          const tint = ergEnterpriseTokens.statusTint[code?.tone ?? "neutral"];
          const off = code?.tone === "neutral";
          const error = code?.tone === "error";
          const current = cell.date === selected;
          return (
            <ButtonBase
              aria-current={cell.today ? "date" : undefined}
              aria-label={`${dayMonth(cell.date)}${code?.label ? `, ${code.label}` : ""}`}
              aria-pressed={selected ? current : undefined}
              key={cell.date}
              onClick={() => onSelect(cell.date as string)}
              sx={{
                alignItems: { xs: "center", md: "flex-start" },
                bgcolor: current ? ergEnterpriseTokens.color.primarySofter : error ? tint.bg : "transparent",
                borderTop: 1,
                borderColor: "divider",
                color: off ? "text.secondary" : "text.primary",
                flexDirection: "column",
                gap: 0.5,
                justifyContent: "flex-start",
                minHeight: { xs: 56, md: 84 },
                px: { xs: 0.25, md: 1 },
                py: 1,
                "&:hover": { bgcolor: current ? ergEnterpriseTokens.color.primarySofter : "action.hover" },
              }}
            >
              <Typography
                component="span"
                sx={{
                  alignItems: "center",
                  borderRadius: `${ergEnterpriseTokens.radius.chip}px`,
                  display: "inline-flex",
                  fontVariantNumeric: "tabular-nums",
                  height: 26,
                  justifyContent: "center",
                  minWidth: 26,
                  ...(cell.today ? { bgcolor: "primary.main", color: "primary.contrastText" } : null),
                }}
                variant={off ? "body2" : "subtitle2"}
              >
                {Number(cell.date.slice(8))}
              </Typography>
              {code && cell.status !== "OFF" ? (
                <Box aria-hidden sx={{ alignItems: "flex-start", display: "flex", gap: 0.625, maxWidth: "100%", px: { md: 0.5 } }}>
                  {off ? null : <Box sx={{ bgcolor: tint.dot, borderRadius: "50%", flexShrink: 0, height: 6, mt: { md: 0.75 }, width: 6 }} />}
                  <Typography color={error ? tint.color : "text.secondary"} component="span" sx={{ display: { xs: "none", md: "block" }, textAlign: "left" }} variant="caption">{code.label}</Typography>
                </Box>
              ) : null}
            </ButtonBase>
          );
        })}
      </Box>
      <Box sx={{ borderTop: 1, borderColor: "divider", display: { xs: "flex", md: "none" }, flexWrap: "wrap", gap: "6px 14px", justifyContent: "center", px: 1.5, py: 1.25 }}>
        {LEGEND.map(({ tone, label }) => (
          <Box key={label} sx={{ alignItems: "center", display: "flex", gap: 0.625 }}>
            <Box aria-hidden sx={{ bgcolor: ergEnterpriseTokens.statusTint[tone].dot, borderRadius: "50%", height: 6, width: 6 }} />
            <Typography color="text.secondary" variant="caption">{label}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
