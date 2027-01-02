import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import EventNoteRoundedIcon from "@mui/icons-material/EventNoteRounded";
import FactCheckRoundedIcon from "@mui/icons-material/FactCheckRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { ErgBar, ErgCard, ergCardRowSx } from "@/components/erg-mui/erg-card-parts";
import { ErgEmptyState, ErgErrorState, ErgSkeleton, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import {
  loadLmsMyTeachingCalendar,
  teachingCalendarQueryKeys,
  TEACHING_CALENDAR_WORKSPACE_GC_TIME_MS,
  TEACHING_CALENDAR_WORKSPACE_STALE_TIME_MS,
  type MyTeachingCalendarInput,
  type TeachingCalendarEvent,
} from "@/features/teaching-calendar/api/teaching-calendar-api";
import { todayInput } from "@/domain/formatters/format-date";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import { useServerNow } from "@/lib/server-clock";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

type LessonLinks = { attendance: string; classLog: string; assign: string };

/** Deep links for one lesson card; class and date travel as query params. */
export function buildLessonLinks(event: Pick<TeachingCalendarEvent, "classId" | "date" | "id">): LessonLinks {
  const lesson = (path: string, withDate: boolean) => {
    const params = new URLSearchParams({ classId: event.classId });
    if (withDate) {
      params.set("date", event.date);
      params.set("scheduleId", event.id);
    }
    return `${teacherPath(path)}?${params.toString()}`;
  };
  return {
    assign: lesson("/homework/assign", false),
    attendance: lesson("/attendance", true),
    classLog: lesson("/class-log", true),
  };
}

export function sortTodayLessons(events: TeachingCalendarEvent[]) {
  return events
    .filter((event) => event.status !== "CANCELLED")
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

/** "T1–2" from the period range; empty when the schedule carries no period. */
export function periodLabel(event: Pick<TeachingCalendarEvent, "periodCount" | "periodStart">) {
  if (!event.periodStart) return "";
  const last = event.periodStart + Math.max(event.periodCount, 1) - 1;
  return last > event.periodStart ? `T${event.periodStart}–${last}` : `T${event.periodStart}`;
}

/** The lesson running now, else the next one, else the last one; "HH:mm" compares as text. */
export function focusLessonId(lessons: TeachingCalendarEvent[], nowHHmm: string) {
  return (lessons.find((lesson) => lesson.endTime.slice(0, 5) > nowHHmm) ?? lessons[lessons.length - 1])?.id;
}

const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const inTime = (left: number) => (left >= 60 ? `${Math.floor(left / 60)} giờ${left % 60 ? ` ${left % 60} phút` : ""}` : `${left} phút`);

/** Where a lesson stands: words for its chip, and how much of it has passed while it runs. */
export function lessonState(lesson: Pick<TeachingCalendarEvent, "endTime" | "startTime">, nowHHmm: string) {
  const [start, end, now] = [minutes(lesson.startTime), minutes(lesson.endTime), minutes(nowHHmm)];
  if (now < start) return { label: `Còn ${inTime(start - now)}`, progress: null, state: "next", tone: "neutral" } as const;
  if (now < end) return { label: `Đang dạy · còn ${inTime(end - now)}`, progress: Math.round(((now - start) / Math.max(end - start, 1)) * 100), state: "now", tone: "info" } as const;
  return { label: "Đã xong", progress: null, state: "done", tone: "success" } as const;
}

const DOT = { done: "success.main", next: "text.disabled", now: "primary.main" } as const;

/** One card for the computer and the phone: the lesson of the moment opens with its actions, the others are one line each and open on a press. */
export function TodayLessonsList({
  error,
  events,
  isLoading,
  noSchool,
  nowHHmm = clockNow(),
  onNavigate,
  onOpenSchedule,
}: {
  error?: boolean;
  events: TeachingCalendarEvent[];
  isLoading?: boolean;
  /** Teacher has no published lesson yet, so no school: explain who assigns one. */
  noSchool?: boolean;
  nowHHmm?: string;
  onNavigate: (href: string) => void;
  onOpenSchedule: () => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const scheduleAction = <Button onClick={onOpenSchedule} variant="outlined">Xem lịch</Button>;
  const inset = { pb: 2, px: { xs: 2, md: 2.5 } } as const;
  if (isLoading) return <Box sx={inset}><ErgSkeleton height={132} variant="rounded" /></Box>;
  if (error) {
    return <Box sx={inset}><ErgErrorState action={scheduleAction} description="Không tải được lịch dạy hôm nay. Mở Lịch dạy để thử lại." title="Chưa tải được tiết dạy" /></Box>;
  }
  const lessons = sortTodayLessons([...events]);
  if (lessons.length === 0) {
    return (
      <Box sx={inset}>
        <ErgEmptyState
          action={scheduleAction}
          description={noSchool ? "Bạn chưa được xếp lịch dạy ở trường nào. Phòng Đào tạo sẽ xếp lịch cho bạn, trường và lớp sẽ tự hiện ở đây." : "Hôm nay bạn không có tiết nào được xếp lịch. Mở Lịch dạy để xem các ngày khác."}
          icon={<EventNoteRoundedIcon />}
          title="Hôm nay không có tiết dạy"
        />
      </Box>
    );
  }
  const open = lessons.find((lesson) => lesson.id === (picked ?? focusLessonId(lessons, nowHHmm))) ?? lessons[0];
  return (
    <>
      <Box sx={{ px: { xs: 1.5, md: 2.5 }, pb: lessons.length > 1 ? 2 : { xs: 1.5, md: 2.5 } }}><OpenLesson lesson={open} nowHHmm={nowHHmm} onNavigate={onNavigate} /></Box>
      {lessons.filter((lesson) => lesson.id !== open.id).map((lesson) => {
        const state = lessonState(lesson, nowHHmm);
        return (
          <ButtonBase data-testid="today-lesson-card" key={lesson.id} onClick={() => setPicked(lesson.id)} sx={{ ...ergCardRowSx, minHeight: 60, textAlign: "left", width: "100%", "&:hover": { bgcolor: "action.hover" } }}>
            <Box sx={{ flexShrink: 0, fontVariantNumeric: "tabular-nums", width: 46 }}>
              <Typography component="span" sx={{ display: "block" }} variant="subtitle2">{lesson.startTime.slice(0, 5)}</Typography>
              <Typography color="text.secondary" component="span" variant="caption">{periodLabel(lesson)}</Typography>
            </Box>
            <Box aria-hidden sx={{ bgcolor: DOT[state.state], borderRadius: "50%", flexShrink: 0, height: 10, width: 10 }} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography component="span" noWrap sx={{ display: "block" }} variant="subtitle2">{lessonTitle(lesson)}</Typography>
              {lesson.roomName ? <Typography color="text.secondary" component="span" noWrap sx={{ display: "block" }} variant="caption">{lesson.roomName}</Typography> : null}
            </Box>
            <ErgStatusChip dot={false} label={state.label} tone={state.tone} />
          </ButtonBase>
        );
      })}
    </>
  );
}

const lessonTitle = (lesson: TeachingCalendarEvent) => `Lớp ${lesson.className} · ${lesson.subjectName ?? lesson.title}`;

function OpenLesson({ lesson, nowHHmm, onNavigate }: { lesson: TeachingCalendarEvent; nowHHmm: string; onNavigate: (href: string) => void }) {
  const links = buildLessonLinks(lesson);
  const state = lessonState(lesson, nowHHmm);
  const running = state.state === "now";
  const action = { flex: { xs: 1, md: "none" }, minHeight: { xs: 46, md: 40 }, px: { xs: 1, md: 2 }, whiteSpace: "nowrap" } as const;
  return (
    <Box data-testid="today-lesson-card" sx={{ bgcolor: running ? t.color.primarySofter : t.color.surfaceSubtle, border: 1, borderColor: running ? t.color.primarySoft : "divider", borderRadius: `${t.radius.card}px`, p: { xs: 2, md: 2.5 } }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1, justifyContent: "space-between" }}>
        <ErgStatusChip dot={false} label={state.label} sx={running ? { bgcolor: "primary.main", color: "primary.contrastText" } : undefined} tone={state.tone} />
        <Typography color="text.secondary" sx={{ ...t.type.small, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{lesson.startTime.slice(0, 5)} – {lesson.endTime.slice(0, 5)}</Typography>
      </Box>
      <Box sx={{ alignItems: { md: "flex-end" }, display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 1.75, justifyContent: "space-between", mt: 1.5 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h3" variant="h3">{lessonTitle(lesson)}</Typography>
          <Typography color="text.secondary" sx={t.type.small}>{[periodLabel(lesson), lesson.roomName].filter(Boolean).join(" · ")}</Typography>
        </Box>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          <Button onClick={() => onNavigate(links.attendance)} startIcon={<FactCheckRoundedIcon />} sx={action} variant="contained">Điểm danh</Button>
          <Button onClick={() => onNavigate(links.classLog)} startIcon={<MenuBookRoundedIcon />} sx={action} variant="outlined">Sổ đầu bài</Button>
          <Button onClick={() => onNavigate(links.assign)} sx={{ ...action, flex: { xs: "1 1 100%", md: "none" } }} variant="text">Giao bài lớp này</Button>
        </Box>
      </Box>
      {state.progress === null ? null : <Box sx={{ mt: 1.75 }}><ErgBar percent={state.progress} /></Box>}
    </Box>
  );
}

const clockNow = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
};

/** Today's published lessons for the signed-in teacher (shared by the desktop panel and the mobile home). */
export function useTodayLessons() {
  const { session } = useAuthSession("lms");
  const tenantId = session?.tenantId || getDefaultTenantId();
  const date = todayInput();
  const input: MyTeachingCalendarInput = { from: date, statuses: ["PUBLISHED"], tenantId, to: date, viewMode: "ALL" };
  const query = useQuery({
    enabled: Boolean(tenantId),
    gcTime: TEACHING_CALENDAR_WORKSPACE_GC_TIME_MS,
    queryFn: ({ signal }) => loadLmsMyTeachingCalendar(input, signal),
    queryKey: teachingCalendarQueryKeys.workspace("lms", "teacher", input),
    refetchOnWindowFocus: false,
    retry: false,
    staleTime: TEACHING_CALENDAR_WORKSPACE_STALE_TIME_MS,
  });
  return {
    date,
    events: query.data?.events ?? [],
    isError: query.isError,
    isLoading: query.isLoading && Boolean(tenantId),
  };
}

export function TodayLessonsPanel({ noSchool, onOpenSchedule }: { noSchool?: boolean; onOpenSchedule: () => void }) {
  const navigate = useNavigate();
  const lessons = useTodayLessons();
  // Keeps the running lesson, its minutes and its bar right on a page left open.
  useServerNow();
  const now = clockNow();
  const today = sortTodayLessons([...lessons.events]);
  const done = today.filter((lesson) => lessonState(lesson, now).state === "done").length;
  return (
    <ErgCard
      action={today.length ? <Typography color="text.secondary" sx={t.type.small}>{done} / {today.length} tiết đã xong</Typography> : null}
      flush
      title="Tiết dạy hôm nay"
    >
      <TodayLessonsList
        error={lessons.isError}
        events={lessons.events}
        isLoading={lessons.isLoading}
        noSchool={noSchool}
        nowHHmm={now}
        onNavigate={(href) => void navigate({ href })}
        onOpenSchedule={onOpenSchedule}
      />
    </ErgCard>
  );
}
