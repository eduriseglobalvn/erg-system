import { useMemo } from "react";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";

import { ErgCard } from "@/components/erg-mui/erg-card-parts";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import type { TeachingCalendarEvent } from "../../api/teaching-calendar-workspace-types";
import { dayLabel, schoolPlainName } from "../../domain/schedule-copy";
import { classTonesOf, currentOrNext } from "../../domain/teacher-week-model";
import { LEAVE, t } from "./teacher-board-styles";
import { TeacherEventDetail } from "./teacher-event-detail";

type Props = {
  events: readonly TeachingCalendarEvent[];
  leave: ReadonlyMap<string, "FULL" | "AM" | "PM">;
  newBatchIds: ReadonlySet<string>;
  now: Date;
  /** The lesson pressed in the grid; without one the card follows the lesson of the moment, and the last one once the week is over. */
  selected?: TeachingCalendarEvent;
  today: string;
  weekTitle: string;
};

/** Cột phải: chi tiết một tiết, số tiết theo lớp (kèm trường, vai trò khi có nhiều hơn một), ngày nghỉ và lối xin nghỉ. */
export function TeacherSidePanel({ events, leave, newBatchIds, now, selected, today, weekTitle }: Props) {
  const live = useMemo(() => events.filter((event) => event.status !== "CANCELLED"), [events]);
  const tones = useMemo(() => classTonesOf(events), [events]);
  const hasAssistant = live.some((event) => event.myRole === "ASSISTANT");
  const rows = useMemo(() => {
    const manySchools = new Set(live.map((event) => event.schoolId)).size > 1;
    const byKey = new Map<string, { classId: string; count: number; label: string; assistant: boolean }>();
    for (const event of live) {
      const assistant = event.myRole === "ASSISTANT";
      const key = `${event.classId}|${assistant}`;
      const label = [`Lớp ${event.className}`, manySchools ? schoolPlainName(event.schoolName) : "", hasAssistant ? (assistant ? "trợ giảng" : "dạy chính") : ""].filter(Boolean).join(" · ");
      byKey.set(key, { assistant, classId: event.classId, count: (byKey.get(key)?.count ?? 0) + 1, label });
    }
    return [...byKey.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "vi", { numeric: true }));
  }, [hasAssistant, live]);
  const leaveRows = [...leave.keys()].sort();
  const shown = selected ?? currentOrNext(events, now) ?? [...live].sort((a, b) => b.startAt.localeCompare(a.startAt))[0];
  return (
    <Box aria-label="Tóm tắt lịch" component="aside" sx={{ display: "flex", flex: "0 0 320px", flexDirection: "column", gap: 2, width: 320 }}>
      {shown ? <ErgCard><TeacherEventDetail event={shown} isNew={Boolean(shown.batchId && newBatchIds.has(shown.batchId))} now={now} today={today} /></ErgCard> : null}
      {live.length ? (
        <ErgCard title={weekTitle}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25, typography: "body2" }}>
            {rows.map((row) => {
              const tone = t.schedule.tones[tones.get(row.classId) ?? "blue"];
              return (
                <Box key={`${row.classId}|${row.assistant}`} sx={{ alignItems: "center", display: "flex", gap: 1.25 }}>
                  <Box aria-hidden sx={{ bgcolor: row.assistant ? "background.paper" : tone.border, border: `1px ${row.assistant ? "dashed" : "solid"} ${tone.border}`, borderRadius: "3px", flexShrink: 0, height: 10, width: 10 }} />
                  <Box component="span" sx={{ flex: 1, minWidth: 0 }}>{row.label}</Box>
                  <Typography component="strong" variant="subtitle2">{row.count} tiết</Typography>
                </Box>
              );
            })}
            <Box sx={{ borderTop: `1px solid ${t.color.divider}`, display: "flex", justifyContent: "space-between", pt: 1.25 }}>
              <Box component="span" sx={{ color: "text.secondary" }}>Tổng cộng</Box><Typography component="strong" variant="subtitle2">{live.length} tiết</Typography>
            </Box>
            {hasAssistant ? <Typography color="text.secondary" variant="caption">Ô nét đứt là tiết trợ giảng, tính vào tải tuần.</Typography> : null}
          </Box>
        </ErgCard>
      ) : null}
      <ErgCard aria-label="Ngày nghỉ" title={leaveRows.length ? "Ngày nghỉ" : undefined}>
        {leaveRows.map((day) => (
          <Box key={day} sx={{ display: "flex", gap: 1.25, mb: 1.5 }}>
            <Box component="span" sx={{ bgcolor: LEAVE.bar, borderRadius: `${t.radius.chip}px`, flex: "none", width: 4 }} />
            <div><Typography component="strong" variant="subtitle2">{dayLabel(day)} · Nghỉ phép</Typography><Typography color="text.secondary" component="p" variant="caption">Đơn đã duyệt · tiết hôm đó tự huỷ, trường đã được báo</Typography></div>
          </Box>
        ))}
        <Box sx={{ alignItems: "center", display: "flex", gap: 1, justifyContent: "space-between" }}>
          <div><Typography variant="subtitle2">Cần nghỉ dạy?</Typography><Typography color="text.secondary" component="p" variant="caption">Gửi đơn để được duyệt</Typography></div>
          <Link href={teacherPath("/timekeeping/requests")} sx={{ color: t.color.primaryHover, typography: "subtitle2" }} underline="hover">Xin nghỉ phép</Link>
        </Box>
      </ErgCard>
    </Box>
  );
}
