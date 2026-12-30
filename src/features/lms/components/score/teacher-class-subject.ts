import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { useClassSubjectOptions, type ClassSubjectOption } from "@/features/lms/api/class-subject-options";
import {
  loadLmsMyTeachingCalendar,
  TEACHING_CALENDAR_WORKSPACE_GC_TIME_MS,
  TEACHING_CALENDAR_WORKSPACE_STALE_TIME_MS,
  teachingCalendarQueryKeys,
  type MyTeachingCalendarInput,
  type TeachingCalendarEvent,
} from "@/features/teaching-calendar/api/teaching-calendar-api";
import { getDefaultTenantId } from "@/lib/graphql-client";

type Lesson = Pick<TeachingCalendarEvent, "classId" | "startAt" | "subjectId" | "subjectName">;

/** The server allows 42 days a call: four weeks back covers a holiday, two weeks ahead a class that has not started. */
const DAYS_BACK = 27;
const DAYS_AHEAD = 13;

function dayInput(offset: number) {
  const day = new Date();
  day.setDate(day.getDate() + offset);
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
}

/** The subjects of the teacher's own lessons in the class, and the one of the lesson running or last taught (else the next one). */
export function subjectsTaught(lessons: readonly Lesson[], classId: string | undefined, now: number) {
  const own = lessons
    .filter((lesson) => lesson.classId === classId && lesson.subjectId)
    .sort((left, right) => Date.parse(left.startAt) - Date.parse(right.startAt));
  const options: ClassSubjectOption[] = [...new Map(own.map((lesson) => [lesson.subjectId!, lesson.subjectName || lesson.subjectId!]))]
    .map(([id, name]) => ({ id, name }));
  const current = own.filter((lesson) => Date.parse(lesson.startAt) <= now).at(-1) ?? own[0];
  return { current: current?.subjectId ?? "", options };
}

/**
 * The subject the teacher teaches this class. "Gán lớp phụ trách" stores no subject, so it comes from the timetable;
 * only a teacher without lessons in a class of several subjects has to choose (`current` is then empty).
 */
export function useTeacherClassSubject(accountId: string, tenantId: string | undefined, schoolId?: string, classId?: string) {
  const [openedAt] = useState(() => Date.now()); // the subject must not switch by itself while the teacher types
  const fallback = useClassSubjectOptions(schoolId, classId);
  const input: MyTeachingCalendarInput = {
    classIds: classId ? [classId] : [],
    from: dayInput(-DAYS_BACK),
    statuses: ["PUBLISHED"],
    tenantId: tenantId || getDefaultTenantId(),
    to: dayInput(DAYS_AHEAD),
    viewMode: "ALL",
  };
  const calendar = useQuery({
    enabled: Boolean(classId),
    gcTime: TEACHING_CALENDAR_WORKSPACE_GC_TIME_MS,
    meta: { silent: true }, // without a timetable the class's own subjects are offered
    queryFn: ({ signal }) => loadLmsMyTeachingCalendar(input, signal),
    queryKey: [...teachingCalendarQueryKeys.workspace("lms", "score-sheet-subject", input), accountId],
    staleTime: TEACHING_CALENDAR_WORKSPACE_STALE_TIME_MS,
  });
  if (calendar.isLoading) return { current: "", isLoading: true, options: [] };
  const taught = subjectsTaught(calendar.data?.events ?? [], classId, openedAt);
  if (taught.options.length) return { ...taught, isLoading: false };
  return { current: fallback.options.length === 1 ? fallback.options[0].id : "", isLoading: fallback.isLoading, options: fallback.options };
}
