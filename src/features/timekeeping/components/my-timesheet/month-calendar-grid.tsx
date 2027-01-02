import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { todayInput } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import type { RequestView } from "../../api/timekeeping-types";
import { dayMark, pendingDates, type DayMark, type MonthDay } from "../../model/month-day";
import { dayMonth, monthGridCells } from "./timesheet-summary";

const HEADERS = [["T2", "Thứ 2"], ["T3", "Thứ 3"], ["T4", "Thứ 4"], ["T5", "Thứ 5"], ["T6", "Thứ 6"], ["T7", "Thứ 7"], ["CN", "Chủ nhật"]];
const phone = { display: { xs: "block", md: "none" } } as const;
const wide = { display: { xs: "none", md: "block" } } as const;

/** Event block of one day: punch times and status, coloured by status like an entry of a calendar app. */
function DayEvent({ mark }: { mark: DayMark }) {
  const tint = t.statusTint[mark.tone];
  const [start, end] = mark.times.split("–");
  return (
    <Box aria-hidden sx={{ bgcolor: tint.bg, borderLeft: { xs: 0, md: 3 }, borderColor: { md: tint.dot }, borderRadius: `${t.radius.xs}px`, color: tint.color, px: { xs: 0.25, md: 0.75 }, py: { xs: 0.25, md: 0.5 }, textAlign: { xs: "center", md: "left" }, width: "100%" }} style={{ borderLeftColor: tint.dot }}>
      <Box component="span" sx={{ ...t.type.micro, ...phone, fontVariantNumeric: "tabular-nums", lineHeight: 1.25 }}>{mark.times ? <>{start}<br />{end}</> : mark.label}</Box>
      {mark.times ? <Box component="span" sx={{ ...t.type.label, ...wide, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{mark.times}</Box> : null}
      <Box component="span" sx={{ ...(mark.times ? t.type.micro : t.type.label), ...wide }}>{mark.label}</Box>
    </Box>
  );
}

type MonthCalendarGridProps = { period: string; days: readonly MonthDay[]; onSelect: (date: string) => void; selected?: string; requests?: readonly RequestView[] };

/** G04 calendar, laid out like a calendar app: Monday first, one button per day (name e.g. "14/10, Thiếu giờ ra"). */
export function MonthCalendarGrid({ period, days, onSelect, selected, requests = [] }: MonthCalendarGridProps) {
  const byDate = new Map(days.map((day) => [day.date, day]));
  const cells = monthGridCells(period, days);
  const pending = pendingDates(requests, cells.flatMap((cell) => cell.date ?? []));
  const today = todayInput();
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
      {HEADERS.map(([short, long], index) => (
        <Typography color={index > 4 ? "text.disabled" : "text.secondary"} key={short} sx={{ py: { xs: 0.75, md: 1.25 }, textAlign: "center" }} variant="caption">
          <Box component="span" sx={phone}>{short}</Box>
          <Box aria-hidden component="span" sx={wide}>{long}</Box>
        </Typography>
      ))}
      {cells.map((cell, index) => {
        const frame = { borderColor: "divider", borderStyle: "solid", borderWidth: 0, borderTopWidth: "1px", borderLeftWidth: { md: index % 7 ? "1px" : 0 } } as const;
        const weekend = index % 7 > 4;
        if (!cell.date) return <Box key={`pad-${index}`} sx={{ ...frame, bgcolor: "action.hover" }} />;
        const date = cell.date;
        const day = byDate.get(date);
        // Of the days ahead only a holiday or approved leave is known.
        const mark = date > today && day?.status !== "HOLIDAY" && day?.status !== "LEAVE" ? null : dayMark(day);
        const current = date === selected;
        return (
          <ButtonBase
            aria-current={cell.today ? "date" : undefined}
            aria-label={[dayMonth(date), mark?.label, pending.has(date) ? "có đơn chờ duyệt" : ""].filter(Boolean).join(", ")}
            aria-pressed={current}
            key={date}
            onClick={() => onSelect(date)}
            sx={{ ...frame, alignItems: "center", bgcolor: weekend ? "action.hover" : "transparent", boxShadow: current ? `inset 0 0 0 2px ${t.color.primary}` : "none", flexDirection: "column", gap: 0.5, justifyContent: "flex-start", minHeight: { xs: 72, md: 108 }, px: { xs: 0.25, md: 0.75 }, py: 0.75, "&:hover": { bgcolor: "action.selected" } }}
          >
            <Box sx={{ alignItems: "center", display: "flex", justifyContent: { xs: "center", md: "space-between" }, position: "relative", width: "100%" }}>
              <Typography component="span" sx={{ bgcolor: cell.today ? "primary.main" : "transparent", borderRadius: `${t.radius.chip}px`, color: cell.today ? "primary.contrastText" : weekend ? "text.secondary" : "text.primary", fontVariantNumeric: "tabular-nums", height: 26, lineHeight: "26px", minWidth: 26, textAlign: "center" }} variant="subtitle2">{Number(date.slice(8))}</Typography>
              {day?.periodCount ? <Box component="span" sx={{ ...t.type.micro, ...wide, color: "text.secondary" }}>{day.periodCount} tiết</Box> : null}
            </Box>
            {mark ? <DayEvent mark={mark} /> : null}
            {pending.has(date) ? (
              <Box aria-hidden sx={{ ...t.type.micro, bgcolor: { xs: t.statusTint.warning.dot, md: "transparent" }, border: { md: "1px dashed" }, borderRadius: `${t.radius.xs}px`, color: t.statusTint.warning.color, height: { xs: 4, md: "auto" }, overflow: "hidden", px: 0.75, textAlign: "left", width: { xs: 20, md: "100%" } }}><Box component="span" sx={wide}>Đơn chờ duyệt</Box></Box>
            ) : null}
          </ButtonBase>
        );
      })}
    </Box>
  );
}
