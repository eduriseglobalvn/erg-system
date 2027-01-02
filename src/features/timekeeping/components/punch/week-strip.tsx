import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { useTimekeepingMonth } from "../../api/timekeeping-query";
import { dayMark, type MonthDay } from "../../model/month-day";
import { dayMonth } from "../my-timesheet/timesheet-summary";
import { PunchCard } from "./punch-card";
import { hhmm, periodOf } from "./punch-format";

const NAMES = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const pad = (n: number) => String(n).padStart(2, "0");

/** «Tuần này»: each day with its status and punch times; a day opens in «Công của tôi». */
export function WeekStrip({ inTime, now, onOpen }: { inTime: string; now: Date; onOpen: (date: string) => void }) {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const week = NAMES.map((name, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return { name, date: `${periodOf(d)}-${pad(d.getDate())}`, number: d.getDate() };
  });
  const first = useTimekeepingMonth(week[0].date.slice(0, 7)).data;
  const last = useTimekeepingMonth(week[6].date.slice(0, 7)).data;
  const days = new Map<string | undefined, MonthDay>([...(first?.days ?? []), ...(last?.days ?? [])].map((day) => [day.date, day]));
  const today = `${periodOf(now)}-${pad(now.getDate())}`;
  return (
    <PunchCard sx={{ px: { xs: 1, md: 1.5 }, py: 1.5 }}>
      <Typography component="h2" sx={{ mb: 1, px: 1 }} variant="h6">Tuần này</Typography>
      <Box sx={{ display: "grid", gap: 0.5, gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
        {week.map(({ name, date, number }) => {
          const day = days.get(date);
          const mark = date < today ? dayMark(day) : null;
          const current = date === today;
          return (
            <ButtonBase
              aria-current={current ? "date" : undefined}
              aria-label={`${name} ${dayMonth(date)}${mark ? `, ${mark.label}` : ""}`}
              key={date}
              onClick={() => onOpen(date)}
              sx={{ bgcolor: current ? "primary.main" : mark ? t.statusTint[mark.tone].bg : "transparent", borderRadius: `${t.radius.control}px`, color: current ? "primary.contrastText" : mark ? t.statusTint[mark.tone].color : "text.secondary", flexDirection: "column", gap: 0.25, justifyContent: "flex-start", minHeight: 76, px: 0.25, py: 1, "&:hover": { filter: "brightness(0.97)" } }}
            >
              <Typography component="span" variant="caption">{name}</Typography>
              <Typography component="span" sx={{ fontVariantNumeric: "tabular-nums" }} variant="h5">{number}</Typography>
              <Box component="span" sx={{ ...t.type.micro, fontVariantNumeric: "tabular-nums" }}>{current ? inTime || "–" : mark ? hhmm(day?.inTime) || mark.label : " "}</Box>
            </ButtonBase>
          );
        })}
      </Box>
    </PunchCard>
  );
}
