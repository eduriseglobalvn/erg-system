import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import FactCheckRoundedIcon from "@mui/icons-material/FactCheckRounded";
import LayersRoundedIcon from "@mui/icons-material/LayersRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import PlaceRoundedIcon from "@mui/icons-material/PlaceRounded";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import type { TeachingCalendarEvent } from "../../api/teaching-calendar-workspace-types";
import { dayLabel } from "../../domain/schedule-copy";
import { isRunning } from "../../domain/teacher-week-model";
import { t } from "./teacher-board-styles";

/** Attendance and class log of one lesson; the two places a teacher goes from the calendar. */
export function LessonActions({ event, tall = false }: { event: TeachingCalendarEvent; tall?: boolean }) {
  const query = `?classId=${event.classId}&date=${event.date}&scheduleId=${event.id}`;
  const sx = { flex: 1, minHeight: tall ? 46 : 40, px: 1, whiteSpace: "nowrap" } as const;
  return (
    <Box sx={{ display: "flex", gap: 1 }}>
      <Button href={`${teacherPath("/attendance")}${query}`} startIcon={<FactCheckRoundedIcon />} sx={sx} variant="contained">Điểm danh</Button>
      <Button href={`${teacherPath("/class-log")}${query}`} startIcon={<MenuBookRoundedIcon />} sx={sx} variant="outlined">Sổ đầu bài</Button>
    </Box>
  );
}

const Line = ({ children, icon }: { children: ReactNode; icon: ReactNode }) => (
  <Box sx={{ alignItems: "flex-start", color: "text.secondary", display: "flex", gap: 1.25, "& svg": { flexShrink: 0, fontSize: t.size.iconMd } }}>
    {icon}<Typography component="span" sx={{ color: "text.primary" }} variant="body2">{children}</Typography>
  </Box>
);

/** Everything known about one lesson: the card beside the grid on a computer, the popover on a phone. */
export function TeacherEventDetail({ event, isNew, now, today }: { event: TeachingCalendarEvent; isNew: boolean; now: Date; today: string }) {
  const assistant = event.myRole === "ASSISTANT";
  const subject = [event.subjectName, event.levelName].filter(Boolean).join(" · ");
  const withWhom = assistant ? `Dạy chính: ${event.mainTeacherName ?? "—"}` : event.assistantName ? `Trợ giảng: ${event.assistantName}` : "";
  const state = event.status === "CANCELLED" ? { label: "Đã huỷ", tone: "warning" } as const
    : isRunning(event, now) ? { label: "Đang dạy", tone: "info" } as const
      : new Date(event.endAt) <= now ? { label: "Đã xong", tone: "success" } as const : { label: "Sắp tới", tone: "neutral" } as const;
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
      <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1, justifyContent: "space-between" }}>
        <Typography component="h2" variant="h5">{event.className} · Tiết {event.periodStart}</Typography>
        <Box sx={{ display: "flex", flexShrink: 0, flexWrap: "wrap", gap: 0.5, justifyContent: "flex-end" }}>
          {isNew ? <ErgStatusChip dot={false} label="Mới" tone="info" /> : null}
          {assistant ? <ErgStatusChip dot={false} label="Trợ giảng" tone="neutral" /> : null}
          <ErgStatusChip dot={false} label={state.label} tone={state.tone} />
        </Box>
      </Box>
      <Line icon={<AccessTimeRoundedIcon />}>{event.startTime} – {event.endTime}, {event.date === today ? "hôm nay" : dayLabel(event.date)}</Line>
      <Line icon={<PlaceRoundedIcon />}>{[event.roomName, event.schoolName].filter(Boolean).join(", ")}</Line>
      {subject ? <Line icon={<LayersRoundedIcon />}>{subject}</Line> : null}
      {withWhom ? <Line icon={<PersonRoundedIcon />}>{withWhom}</Line> : null}
      <Box sx={{ mt: 0.5 }}><LessonActions event={event} /></Box>
    </Box>
  );
}
