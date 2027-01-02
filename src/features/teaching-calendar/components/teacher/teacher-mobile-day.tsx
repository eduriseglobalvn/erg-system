import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

import { ergCardSx } from "@/components/erg-mui/erg-card-parts";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import type { TeachingCalendarEvent } from "../../api/teaching-calendar-workspace-types";
import { schoolPlainName } from "../../domain/schedule-copy";
import type { TeacherRoleFilter } from "../../domain/teacher-events";
import { classTonesOf, currentOrNext, isRunning, toMinutes, type ClassTone } from "../../domain/teacher-week-model";
import { TeacherRoleToggle } from "./teacher-calendar-extras";
import { LessonActions } from "./teacher-event-detail";
import { LEAVE, SEMIBOLD, SIZE, t } from "./teacher-board-styles";

const DOW = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

type TabsProps = { days: readonly string[]; events: readonly TeachingCalendarEvent[]; leave: ReadonlyMap<string, string>; onSelect: (day: string) => void; selected: string };

/** Thanh 6 ngay (board mobile): o 62 px, «T2 · 09 · 1 tiết / nghỉ phép / trống». */
export function TeacherDayTabs({ days, events, leave, onSelect, selected }: TabsProps) {
  return (
    <Box aria-label="Ngày trong tuần" role="tablist" sx={{ display: "grid", gap: 0.75, gridTemplateColumns: "repeat(6, minmax(0, 1fr))", px: 2, py: 1 }}>
      {days.map((day) => {
        const count = events.filter((event) => event.date === day && event.status !== "CANCELLED").length;
        const active = day === selected;
        const off = leave.has(day);
        return (
          <ButtonBase
            aria-selected={active} key={day} onClick={() => onSelect(day)} role="tab"
            sx={{ bgcolor: active ? t.color.primary : off ? LEAVE.bg : t.color.surface, border: `1px solid ${active ? t.color.primary : t.color.border}`, borderRadius: `${t.radius.card}px`, color: active ? t.color.surface : off ? LEAVE.text : t.color.text, flexDirection: "column", gap: "1px", height: 68, justifyContent: "center" }}
          >
            <span style={{ fontSize: SIZE.chip }}>{DOW[new Date(`${day}T00:00:00Z`).getUTCDay()]}</span>
            <span style={{ fontSize: "1rem", fontWeight: SEMIBOLD }}>{day.slice(8)}</span>
            <span style={{ fontSize: SIZE.micro }}>{off ? "nghỉ phép" : count ? `${count} tiết` : "trống"}</span>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

type ListProps = { events: readonly TeachingCalendarEvent[]; leaveDay: boolean; newBatchIds: ReadonlySet<string>; now: Date; onOpen: (event: TeachingCalendarEvent, anchor: HTMLElement) => void; tones: ReadonlyMap<string, ClassTone> };

function EventCard({ event, isNew, next, now, onOpen, tone }: { event: TeachingCalendarEvent; isNew: boolean; next: boolean; now: Date; onOpen: ListProps["onOpen"]; tone: ClassTone }) {
  const assistant = event.myRole === "ASSISTANT";
  const cancelled = event.status === "CANCELLED";
  const done = new Date(event.endAt) < now;
  const running = isRunning(event, now);
  const left = Math.ceil((new Date(event.startAt).getTime() - now.getTime()) / 60_000);
  const place = [event.roomName, event.schoolName].filter(Boolean).join(" · ");
  const subject = [event.subjectName, event.levelName].filter(Boolean).join(" · ");
  const withLine = assistant ? `Dạy chính: ${event.mainTeacherName ?? "—"}` : event.assistantName ? `Trợ giảng: ${event.assistantName}` : "";
  const chip = cancelled ? <ErgStatusChip dot={false} label="Đã huỷ" tone="warning" />
    : running ? <ErgStatusChip dot={false} label="Đang dạy" tone="info" />
      : done ? <ErgStatusChip dot={false} label="Đã xong" tone="success" />
        : next && left > 0 && left <= 60 ? <ErgStatusChip dot={false} label={`Còn ${left} phút`} tone="info" /> : null;
  return (
    <Box sx={{ bgcolor: next ? t.color.primarySofter : "background.paper", border: `1px solid ${next ? t.color.primarySoft : t.color.border}`, borderLeft: `4px ${assistant ? "dashed" : "solid"} ${t.schedule.tones[tone].border}`, borderRadius: `${t.radius.card}px`, overflow: "hidden" }}>
      <ButtonBase
        aria-label={`Tiết ${event.periodStart}, ${event.className}`} onClick={(click) => onOpen(event, click.currentTarget)}
        sx={{ alignItems: "flex-start", display: "flex", gap: 1.5, justifyContent: "flex-start", minHeight: 60, opacity: done && !cancelled ? 0.7 : 1, p: 1.75, textAlign: "left", textDecoration: cancelled ? "line-through" : "none", width: "100%" }}
      >
        <Box sx={{ flex: "0 0 48px", fontVariantNumeric: "tabular-nums" }}>
          <Typography component="span" sx={{ display: "block" }} variant="subtitle1">{event.startTime}</Typography>
          <Typography color="text.secondary" component="span" variant="caption">{event.endTime}</Typography>
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="span" sx={{ display: "block" }} variant="subtitle1">Lớp {event.className} · Tiết {event.periodStart}</Typography>
          {[subject, place || schoolPlainName(event.schoolName), withLine].filter(Boolean).map((line) => <Typography color="text.secondary" component="span" key={line} sx={{ ...t.type.small, display: "block" }}>{line}</Typography>)}
        </Box>
        <Box sx={{ alignItems: "flex-end", display: "flex", flexDirection: "column", flexShrink: 0, gap: 0.5 }}>
          {chip}{assistant ? <ErgStatusChip dot={false} label="Trợ giảng" tone="neutral" /> : null}{isNew ? <ErgStatusChip dot={false} label="Mới" tone="info" /> : null}
        </Box>
      </ButtonBase>
      {next ? <Box sx={{ pb: 1.75, px: 1.75 }}><LessonActions event={event} tall /></Box> : null}
    </Box>
  );
}

/** Danh sach tiet cua ngay chon, chia «Sáng» / «Chiều»; the «sắp tới» vien primary 2 px, tiet da qua nhat mau. */
export function TeacherDayList({ events, leaveDay, newBatchIds, now, onOpen, tones }: ListProps) {
  const sorted = [...events].sort((a, b) => a.startAt.localeCompare(b.startAt));
  const nextId = currentOrNext(sorted, now)?.id;
  const sections: [string, TeachingCalendarEvent[]][] = [["Sáng", sorted.filter((event) => toMinutes(event.startTime) < 720)], ["Chiều", sorted.filter((event) => toMinutes(event.startTime) >= 720)]];
  return (
    <Box aria-label="Tiết hôm nay" component="section" sx={{ display: "flex", flexDirection: "column", gap: 1.25, px: 2, pb: 2, pt: "4px" }}>
      {leaveDay ? <Box sx={{ bgcolor: LEAVE.bg, borderRadius: `${t.radius.card}px`, color: LEAVE.text, fontSize: SIZE.panel, fontWeight: SEMIBOLD, px: 1.5, py: "10px" }}>Nghỉ phép · đã duyệt</Box> : null}
      {!sorted.length && !leaveDay ? <Typography sx={{ color: t.color.textMuted, py: 2, textAlign: "center", typography: "body2" }}>Không có lịch dạy trong ngày này.</Typography> : null}
      {sections.filter(([, list]) => list.length).map(([title, list], index) => (
        <Box key={title} sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
          <Typography component="h2" sx={{ color: t.color.textSecondary, fontSize: SIZE.panel, fontWeight: SEMIBOLD, mt: index ? 1 : "6px" }}>{title}</Typography>
          {list.map((event) => <EventCard event={event} isNew={Boolean(event.batchId && newBatchIds.has(event.batchId))} key={event.id} next={event.id === nextId} now={now} onOpen={onOpen} tone={tones.get(event.classId) ?? "blue"} />)}
        </Box>
      ))}
      <ButtonBase href={teacherPath("/timekeeping/requests")} sx={{ ...ergCardSx, display: "flex", justifyContent: "space-between", minHeight: 52, px: 2, typography: "subtitle2" }}>
        Xin nghỉ phép<ChevronRightRoundedIcon sx={{ color: "text.secondary" }} />
      </ButtonBase>
      {sorted.some((event) => event.myRole === "ASSISTANT") ? (
        <Typography sx={{ color: t.color.textMuted, fontSize: SIZE.title, lineHeight: 1.5, mt: "6px" }}>Tiết trợ giảng có viền trái nét đứt và ghi tên giáo viên dạy chính. Tiết dạy chính có trợ giảng thì ghi “Trợ giảng: &lt;tên&gt;”.</Typography>
      ) : null}
    </Box>
  );
}

type PageProps = {
  counts: { all: number; assistant: number; main: number };
  days: readonly string[];
  events: readonly TeachingCalendarEvent[];
  leave: ReadonlyMap<string, string>;
  newBatchIds: ReadonlySet<string>;
  notice: ReactNode;
  now: Date;
  onOpen: ListProps["onOpen"];
  onRole: (role: TeacherRoleFilter) => void;
  onSelect: (day: string) => void;
  role: TeacherRoleFilter;
  selected: string;
};

/** Man mobile theo board: 6 ngay, banner «N tiết mới», [vai tro], danh sach tiet cua ngay chon. */
export function TeacherMobileDay({ counts, days, events, leave, newBatchIds, notice, now, onOpen, onRole, onSelect, role, selected }: PageProps) {
  return (
    <>
      <TeacherDayTabs days={days} events={events} leave={leave} onSelect={onSelect} selected={selected} />
      {notice}
      <Box sx={{ mx: 2, mt: "2px" }}><TeacherRoleToggle counts={counts} fullWidth onChange={onRole} value={role} /></Box>
      <TeacherDayList events={events.filter((event) => event.date === selected)} leaveDay={leave.has(selected)} newBatchIds={newBatchIds} now={now} onOpen={onOpen} tones={classTonesOf(events)} />
    </>
  );
}
