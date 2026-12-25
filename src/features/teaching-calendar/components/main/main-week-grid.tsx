import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Popover from "@mui/material/Popover";
import { alpha } from "@mui/material/styles";

import type { TeachingCalendarEvent } from "@/features/teaching-calendar/api/teaching-calendar-workspace-types";
import { todayInput } from "@/domain/formatters/format-date";
import { weekdayIndex } from "@/features/teaching-calendar/domain/schedule-copy";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { scheduleTokens } from "../shared/schedule-cell-sx";
import { foldedLanes, teacherTone } from "../shared/teacher-tone";

const color = ergEnterpriseTokens.color;
/** Board 6.1: 1,2 px moi phut (72 px/gio), dau luoi 24 px, duoi 24 px. */
const PX = 1.2;
const HEAD = 24;
const DOW = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
/** Past this many side-by-side events a slice is too narrow to read: the rest go behind a "+N" button. */
const MAX_LANES = 4;

/** Mac dinh 07:00-17:00; mo rong khi co tiet som/muon hon (tinh ca gio ket thuc) de khong cat su kien. */
export function hoursFor(events: readonly TeachingCalendarEvent[]) {
  const hours = events.map((event) => Number(event.startTime.slice(0, 2))).filter(Number.isFinite);
  const ends = events.map((event) => event.endTime ? Math.ceil(minutesOf(event.endTime) / 60) - 1 : NaN).filter(Number.isFinite);
  const from = Math.min(7, ...hours);
  const to = Math.max(17, ...hours, ...ends);
  return Array.from({ length: to - from + 1 }, (_, index) => from + index);
}

type Props = {
  days: readonly string[];
  /** Su kien co xung dot loi (co ⚠). */
  errorEventIds: ReadonlySet<string>;
  events: readonly TeachingCalendarEvent[];
  onEventClick: (event: TeachingCalendarEvent, anchor: HTMLElement) => void;
  shortNames: ReadonlyMap<string, string>;
  /** Hien ten truong o dong 2 khi dang xem nhieu truong. */
  showSchool: boolean;
  /** Tone per teacher; the page passes one that keeps teachers apart (teacherTonesFor). */
  toneOf?: typeof teacherTone;
};

/** `hh:mm` -> phut trong ngay. */
export const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** `compact` (narrow slice): line 1 is only the class, so it is not cut to "6/…". */
export function eventLines(event: TeachingCalendarEvent, shortNames: ReadonlyMap<string, string>, showSchool: boolean, error: boolean, compact = false) {
  const main = event.teachers.find((teacher) => teacher.role === "MAIN")?.displayName;
  const line1 = `${error ? "⚠ " : ""}${event.className}${compact ? "" : ` · T${event.periodStart} · ${event.startTime}`}`;
  const line2 = [main, event.roomName, showSchool ? shortNames.get(event.schoolId) ?? event.schoolName : null].filter(Boolean).join(" · ");
  return { line1, line2 };
}

/** Phut trong ngay (gio may), cap nhat moi 60 s cho duong «giờ hiện tại». */
function useNowMinutes() {
  const read = () => { const now = new Date(); return now.getHours() * 60 + now.getMinutes(); };
  const [minutes, setMinutes] = useState(read);
  useEffect(() => { const timer = setInterval(() => setMinutes(read()), 60_000); return () => clearInterval(timer); }, []);
  return minutes;
}

/** Board: xuat ban = nen nhat + vien trai 3px mau GV; nhap = nen trang + vien 1px net dut mau GV; trung = them vong do 2px. */
function eventSx(event: TeachingCalendarEvent, error: boolean, toneOf: typeof teacherTone) {
  const tone = toneOf(event.teachers.find((teacher) => teacher.role === "MAIN")?.userId);
  const base = event.status === "DRAFT"
    ? { backgroundColor: scheduleTokens.surface, border: `1px dashed ${tone.border}`, color: tone.text }
    : { backgroundColor: tone.background, borderLeft: `3px solid ${tone.border}`, color: tone.text };
  return error ? { ...base, boxShadow: `0 0 0 2px ${scheduleTokens.clash.edge}` } : base;
}

/** Luoi tuan/ngay (6.1): cot theo ngay, 72 px/gio; tiet dat theo gio thuc (startTime/endTime); tiet giao nhau chia doi cot. */
export function MainWeekGrid({ days, errorEventIds, events, onEventClick, shortNames, showSchool, toneOf = teacherTone }: Props) {
  const [more, setMore] = useState<{ anchor: HTMLElement; events: readonly TeachingCalendarEvent[] } | null>(null);
  /** Slice `lane` of `lanes` in a day column. */
  const laneSx = (lane: number, lanes: number) => ({ left: lane === 0 ? 3 : `${lane / lanes * 100}%`, width: `calc(${100 / lanes}% - ${lanes === 1 ? 7 : 5}px)` });
  const hours = hoursFor(events);
  const origin = hours[0] * 60;
  const topOf = (minutes: number) => HEAD + (minutes - origin) * PX;
  const today = todayInput();
  const nowMinutes = useNowMinutes();
  const columns = `56px repeat(${days.length}, minmax(0, 1fr))`;
  return (
    <Box aria-label="Lịch giảng dạy" role="grid" sx={{ bgcolor: "background.paper", border: `1px solid ${color.border}`, borderRadius: `${ergEnterpriseTokens.radius.card}px`, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
      <Box role="row" sx={{ borderBottom: `1px solid ${color.border}`, display: "grid", gridTemplateColumns: columns }}>
        <Box />
        {days.map((day) => {
          const isToday = day === today;
          return (
            <Box key={day} role="columnheader" sx={{ borderLeft: `1px solid ${color.divider}`, pb: "6px", pt: 1, textAlign: "center" }}>
              <Box sx={{ color: isToday ? "primary.main" : color.textMuted, typography: "subtitle2", fontSize: "0.6875rem" }}>{DOW[weekdayIndex(day)]}</Box>
              <Box sx={{ bgcolor: isToday ? "primary.main" : undefined, borderRadius: "999px", color: isToday ? "primary.contrastText" : undefined, fontSize: "1.25rem", height: 36, lineHeight: "36px", mt: "2px", mx: "auto", width: 36 }}>{Number(day.slice(8))}</Box>
            </Box>
          );
        })}
      </Box>
      <Box role="row" sx={{ backgroundImage: `repeating-linear-gradient(to bottom, ${color.divider} 0 1px, transparent 1px 72px)`, backgroundPosition: `0 ${HEAD}px`, display: "grid", gridTemplateColumns: columns, height: HEAD + hours.length * 72 }}>
        <Box sx={{ position: "relative" }}>
          {hours.map((hour) => (
            <Box component="span" key={hour} sx={{ color: color.textMuted, fontSize: "0.6875rem", position: "absolute", right: 8, top: topOf(hour * 60) - 7 }}>{String(hour).padStart(2, "0")}:00</Box>
          ))}
        </Box>
        {days.map((day) => {
          const isToday = day === today;
          const showNow = isToday && nowMinutes >= origin && nowMinutes <= (hours.at(-1) as number) * 60 + 60;
          const folded = foldedLanes(events.filter((event) => event.date === day), MAX_LANES);
          return (
            <Box key={day} role="gridcell" sx={{ bgcolor: isToday ? (theme) => alpha(theme.palette.primary.main, 0.03) : undefined, borderLeft: `1px solid ${color.divider}`, position: "relative" }}>
              {folded.shown.map(({ event, lane: index, lanes: count }) => {
                const error = errorEventIds.has(event.id);
                const full = eventLines(event, shortNames, showSchool, error);
                const line1 = count >= 3 ? eventLines(event, shortNames, showSchool, error, true).line1 : full.line1;
                const line2 = full.line2;
                const start = minutesOf(event.startTime);
                return (
                  <ButtonBase
                    aria-label={`${event.date}, ${event.startTime} – ${event.endTime}, ${event.className}`}
                    key={event.id}
                    onClick={(click) => onEventClick(event, click.currentTarget)}
                    sx={[{ alignItems: "flex-start", borderRadius: "6px", boxSizing: "border-box", display: "flex", flexDirection: "column", height: (minutesOf(event.endTime) - start) * PX - 2, justifyContent: "flex-start", overflow: "hidden", position: "absolute", px: "6px", py: "3px", textAlign: "left", top: topOf(start), ...laneSx(index, count) }, eventSx(event, error, toneOf)] as never}
                    title={[full.line1, line2].filter(Boolean).join("\n")}
                  >
                    <Box sx={{ typography: "subtitle2", fontSize: "0.75rem", lineHeight: 1.45, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{line1}</Box>
                    {line2 ? <Box sx={{ fontSize: "0.6875rem", maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{line2}</Box> : null}
                  </ButtonBase>
                );
              })}
              {folded.more.map((group) => {
                const start = minutesOf(group[0].startTime);
                const end = Math.max(...group.map((event) => minutesOf(event.endTime)));
                return (
                  <ButtonBase
                    aria-label={`${group.length} tiết khác lúc ${group[0].startTime}`}
                    key={group[0].id}
                    onClick={(click) => setMore({ anchor: click.currentTarget, events: group })}
                    sx={{ bgcolor: scheduleTokens.neutral.bg, borderRadius: "6px", boxSizing: "border-box", color: scheduleTokens.neutral.text, height: (end - start) * PX - 2, position: "absolute", top: topOf(start), typography: "subtitle2", fontSize: "0.75rem", ...laneSx(MAX_LANES - 1, MAX_LANES) }}
                  >
                    +{group.length}
                  </ButtonBase>
                );
              })}
              {showNow ? (
                <Box aria-hidden data-testid="now-line" sx={{ bgcolor: scheduleTokens.clash.edge, height: 2, left: -5, pointerEvents: "none", position: "absolute", right: 0, top: topOf(nowMinutes), zIndex: 1 }}>
                  <Box component="span" sx={{ bgcolor: scheduleTokens.clash.edge, borderRadius: "999px", height: 10, left: 0, position: "absolute", top: -4, width: 10 }} />
                </Box>
              ) : null}
            </Box>
          );
        })}
      </Box>
      <Popover
        anchorEl={more?.anchor ?? null} anchorOrigin={{ horizontal: "right", vertical: "top" }} onClose={() => setMore(null)} open={Boolean(more)}
        slotProps={{ paper: { sx: { borderRadius: `${ergEnterpriseTokens.radius.card}px`, boxShadow: ergEnterpriseTokens.shadow.float, display: "flex", flexDirection: "column", gap: "4px", p: 1, width: 280 } } }}
      >
        {more?.events.map((event) => {
          const error = errorEventIds.has(event.id);
          const { line1, line2 } = eventLines(event, shortNames, showSchool, error);
          return (
            // The detail popover opens on the "+N" button, which stays on the grid after this list closes.
            <ButtonBase key={event.id} onClick={() => { const anchor = more.anchor; setMore(null); onEventClick(event, anchor); }} sx={[{ alignItems: "flex-start", borderRadius: "6px", flexDirection: "column", px: "8px", py: "4px", textAlign: "left" }, eventSx(event, error, toneOf)] as never}>
              <Box sx={{ typography: "subtitle2", fontSize: "0.75rem" }}>{line1}</Box>
              {line2 ? <Box sx={{ fontSize: "0.6875rem" }}>{line2}</Box> : null}
            </ButtonBase>
          );
        })}
      </Popover>
    </Box>
  );
}
