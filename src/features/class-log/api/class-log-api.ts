import type {
  ClassLogApproveWeekMutation,
  ClassLogChangesQuery,
  ClassLogClassYearQuery,
  ClassLogClassWeekQuery,
  ClassLogConfirmWeekMutation,
  ClassLogCurriculumQuery,
  ClassLogDeclineReopenMutation,
  ClassLogReopenRequestsQuery,
  ClassLogReopenWeekMutation,
  ClassLogRequestReopenMutation,
  ClassLogReviewChangesQuery,
  ClassLogReviewQuery,
  ClassLogSchoolWeekNoQuery,
  ClassLogTeacherWeekQuery,
  ClassLogUpdateEntryMutation,
  UpdateLessonLogEntryInput,
} from "@/lib/api/generated/graphql";
import { getDefaultTenantId, graphQlRequest } from "@/lib/graphql-client";

import ClassLogDocument from "./class-log.graphql?raw";

export type ClassLogWeek = ClassLogTeacherWeekQuery["lms"]["lessonLogTeacherWeek"];
export type ClassLogDay = ClassLogWeek["days"][number];
export type ClassLogPeriod = ClassLogDay["periods"][number];
export type ClassLogChange = ClassLogChangesQuery["lms"]["lessonLogChanges"][number];
export type ClassLogCurriculumRow = ClassLogCurriculumQuery["lms"]["lessonLogCurriculum"][number];
export type ClassLogStats = ClassLogConfirmWeekMutation["confirmLessonLogWeek"];
export type ClassLogEntryInput = UpdateLessonLogEntryInput;
export type ClassLogApproval = ClassLogWeek["approvals"][number];
export type ClassLogReview = ClassLogReviewQuery["lms"]["lessonLogReview"][number];
export type ClassLogReopenRequest = ClassLogReopenRequestsQuery["lms"]["lessonLogReopenRequests"][number];
export type ClassLogWeekKey = { schoolId: string; teacherId: string; weekStart: string };

function request<TData>({ operationName }: { operationName: string }, variables: Record<string, unknown>, signal?: AbortSignal, portal: "lcms" | "lms" = "lms") {
  return graphQlRequest<TData, Record<string, unknown>>({
    operationName, portal, query: ClassLogDocument, signal, tenantId: getDefaultTenantId(), variables,
  });
}

export async function loadTeacherWeek(vars: { weekStart: string; session?: string; status?: string }, signal?: AbortSignal) {
  const data = await request<ClassLogTeacherWeekQuery>({ operationName: "ClassLogTeacherWeek" }, {
    weekStart: vars.weekStart, session: vars.session || null, status: vars.status || null,
  }, signal);
  return data.lms.lessonLogTeacherWeek;
}

export async function loadClassWeek(vars: { classId: string; weekStart: string }, signal?: AbortSignal) {
  const data = await request<ClassLogClassWeekQuery>({ operationName: "ClassLogClassWeek" }, vars, signal);
  return data.lms.lessonLogClassWeek;
}

export async function loadClassYear(vars: { classId: string; date: string; subjectId?: string | null }, signal?: AbortSignal) {
  const data = await request<ClassLogClassYearQuery>({ operationName: "ClassLogClassYear" }, { ...vars, subjectId: vars.subjectId || null }, signal);
  return data.lms.lessonLogClassYear;
}

export async function loadChanges(vars: { weekStart: string; classId?: string }, signal?: AbortSignal) {
  const data = await request<ClassLogChangesQuery>({ operationName: "ClassLogChanges" }, { weekStart: vars.weekStart, classId: vars.classId || null }, signal);
  return data.lms.lessonLogChanges;
}

export async function loadCurriculum(vars: { classId: string; subjectId: string }, signal?: AbortSignal) {
  const data = await request<ClassLogCurriculumQuery>({ operationName: "ClassLogCurriculum" }, vars, signal);
  return data.lms.lessonLogCurriculum;
}

/** School week of the Monday `weekStart`: week 1 holds the first day of the school year. */
export async function loadSchoolWeekNo(vars: { weekStart: string; schoolId?: string }, signal?: AbortSignal) {
  const data = await request<ClassLogSchoolWeekNoQuery>({ operationName: "ClassLogSchoolWeekNo" }, { weekStart: vars.weekStart, schoolId: vars.schoolId || null }, signal);
  return data.lms.schoolWeekNo;
}

export async function updateLessonLogEntry(input: ClassLogEntryInput) {
  const data = await request<ClassLogUpdateEntryMutation>({ operationName: "ClassLogUpdateEntry" }, { input });
  return data.updateLessonLogEntry;
}

export async function confirmLessonLogWeek(weekStart: string) {
  const data = await request<ClassLogConfirmWeekMutation>({ operationName: "ClassLogConfirmWeek" }, { weekStart });
  return data.confirmLessonLogWeek;
}

export async function requestLessonLogReopen(vars: { weekStart: string; schoolId: string; reason: string }) {
  const data = await request<ClassLogRequestReopenMutation>({ operationName: "ClassLogRequestReopen" }, vars);
  return data.requestLessonLogReopen;
}

/** Admin portal: every teacher's log of one school for one week. */
/** `schoolId` and/or `teacherId`; "" leaves one open, never both. */
export async function loadReview({ weekStart, schoolId, teacherId }: ClassLogWeekKey, signal?: AbortSignal) {
  const data = await request<ClassLogReviewQuery>({ operationName: "ClassLogReview" }, { weekStart, schoolId: schoolId || null, teacherId: teacherId || null }, signal, "lcms");
  return data.lms.lessonLogReview;
}

export async function loadReviewChanges(vars: ClassLogWeekKey, signal?: AbortSignal) {
  const data = await request<ClassLogReviewChangesQuery>({ operationName: "ClassLogReviewChanges" }, vars, signal, "lcms");
  return data.lms.lessonLogReviewChanges;
}

export async function loadReopenRequests(signal?: AbortSignal) {
  const data = await request<ClassLogReopenRequestsQuery>({ operationName: "ClassLogReopenRequests" }, {}, signal, "lcms");
  return data.lms.lessonLogReopenRequests;
}

export async function approveLessonLogWeek(input: ClassLogWeekKey) {
  const data = await request<ClassLogApproveWeekMutation>({ operationName: "ClassLogApproveWeek" }, { input }, undefined, "lcms");
  return data.approveLessonLogWeek;
}

export async function reopenLessonLogWeek(input: ClassLogWeekKey, note: string) {
  const data = await request<ClassLogReopenWeekMutation>({ operationName: "ClassLogReopenWeek" }, { input, note: note || null }, undefined, "lcms");
  return data.reopenLessonLogWeek;
}

export async function declineLessonLogReopen(input: ClassLogWeekKey, note: string) {
  const data = await request<ClassLogDeclineReopenMutation>({ operationName: "ClassLogDeclineReopen" }, { input, note: note || null }, undefined, "lcms");
  return data.declineLessonLogReopen;
}
