import { getBackOfficePortal } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import { createApiClient } from "@/lib/api/create-api-client";
import { withQuery } from "./timekeeping-api";
import type {
  CompanySettings,
  CompanySettingsCommand,
  DayCorrectionCommand,
  DayRecord,
  HolidayCommand,
  HolidayConfig,
  HolidayImportPreview,
  HolidayImportResult,
  HolidayImportRow,
  PeriodLockView,
  PolicyCommand,
  PolicyConfig,
  PolicyVersions,
  PunchReviewCommand,
  RecentPunch,
  RemindResult,
  RemoteRuleCommand,
  RemoteRuleConfig,
  SaturdayMode,
  SaturdayModeView,
  ShiftCommand,
  ShiftConfig,
  SiteCommand,
  SiteConfig,
  Timesheet,
  TimesheetAll,
  TodayDashboard,
} from "./timekeeping-types";

const client = () => createApiClient({ portal: getBackOfficePortal(), auth: "required" });
const endpoints = API_ENDPOINTS.timekeeping.admin;

export type AdminTimesheetAllParams = { period: string; team?: string; q?: string };
export type AdminTimesheetParams = { schoolId: string; period: string; team?: string; q?: string; page?: number; size?: number };

/** Admin side (timekeeping.manage). `siteId` on these endpoints is a school id. */
export const timekeepingAdminApi = {
  today: (params: { schoolId?: string; date?: string }, signal?: AbortSignal) =>
    client().request<TodayDashboard>(withQuery(endpoints.today, params), { signal, cache: "no-store" }),
  timesheet: (params: AdminTimesheetParams, signal?: AbortSignal) =>
    client().request<Timesheet>(withQuery(endpoints.timesheet, params), { signal, cache: "no-store" }),
  /** Read-only merge of every school the caller may read. */
  timesheetAll: (params: AdminTimesheetAllParams, signal?: AbortSignal) =>
    client().request<TimesheetAll>(withQuery(endpoints.timesheetAll, params), { signal, cache: "no-store" }),
  /** One key per press: a resent request is not a second reminder. */
  remind: (userIds: string[], idempotencyKey: string) =>
    client().request<RemindResult>(endpoints.remind, { method: "POST", headers: { "Idempotency-Key": idempotencyKey }, body: JSON.stringify({ userIds }) }),
  /** `force` locks while teachers may still send explanations; without it the server answers 409 EXPLANATION_WINDOW_OPEN. */
  lockPeriod: (period: string, schoolId: string, force: boolean) =>
    client().request<PeriodLockView>(endpoints.periodLock(period), { method: "POST", body: JSON.stringify({ schoolId, force }) }),
  reopenPeriod: (period: string, schoolId: string, reason: string) =>
    client().request<PeriodLockView>(endpoints.periodReopen(period), { method: "POST", body: JSON.stringify({ schoolId, reason }) }),
  reviewPunch: (id: string, body: PunchReviewCommand) =>
    client().request<RecentPunch>(endpoints.punchReview(id), { method: "POST", body: JSON.stringify(body) }),
  personDay: (userId: string, date: string, signal?: AbortSignal) =>
    client().request<DayRecord>(endpoints.personDay(userId, date), { signal, cache: "no-store" }),
  correctDay: (userId: string, date: string, body: DayCorrectionCommand) =>
    client().request<DayRecord>(endpoints.personDayCorrect(userId, date), { method: "POST", body: JSON.stringify(body) }),
  // ---- configuration (A04)
  sites: (schoolId: string, signal?: AbortSignal) => client().request<SiteConfig[]>(withQuery(endpoints.sites, { schoolId }), { signal, cache: "no-store" }),
  saveSite: (id: string | undefined, body: SiteCommand) =>
    client().request<SiteConfig>(id ? endpoints.site(id) : endpoints.sites, { method: id ? "PUT" : "POST", body: JSON.stringify(body) }),
  deleteSite: (id: string) => client().request<void>(endpoints.site(id), { method: "DELETE" }),
  saveShift: (id: string | undefined, body: ShiftCommand) =>
    client().request<ShiftConfig>(id ? endpoints.shift(id) : endpoints.shifts, { method: id ? "PUT" : "POST", body: JSON.stringify(body) }),
  // ---- company rule: one policy and one set of shifts for every school
  companySettings: (signal?: AbortSignal) => client().request<CompanySettings>(endpoints.companySettings, { signal, cache: "no-store" }),
  saveCompanySettings: (body: CompanySettingsCommand) =>
    client().request<CompanySettings>(endpoints.companySettings, { method: "PUT", body: JSON.stringify(body) }),
  policy: (schoolId: string, signal?: AbortSignal) => client().request<PolicyVersions>(endpoints.policy(schoolId), { signal, cache: "no-store" }),
  savePolicy: (schoolId: string, body: PolicyCommand) =>
    client().request<PolicyConfig>(endpoints.policy(schoolId), { method: "PUT", body: JSON.stringify(body) }),
  // Days off apply to the whole system: no schoolId.
  holidays: (year: number, signal?: AbortSignal) =>
    client().request<HolidayConfig[]>(withQuery(endpoints.holidays, { year }), { signal, cache: "no-store" }),
  createHoliday: (body: HolidayCommand) => client().request<HolidayConfig[]>(endpoints.holidays, { method: "POST", body: JSON.stringify(body) }),
  updateHoliday: (id: string, body: HolidayCommand) => client().request<HolidayConfig>(endpoints.holiday(id), { method: "PUT", body: JSON.stringify(body) }),
  deleteHoliday: (id: string) => client().request<void>(endpoints.holiday(id), { method: "DELETE" }),
  /** Without `file` the server reads its saved calendar of that year. */
  holidayImportPreview: (year: number, file?: File) => {
    const form = new FormData();
    if (file) form.set("file", file);
    return client().request<HolidayImportPreview>(withQuery(endpoints.holidaysImportPreview, { year }), { method: "POST", body: form });
  },
  importHolidays: (body: { rows: HolidayImportRow[]; confirmPast?: boolean }) =>
    client().request<HolidayImportResult>(endpoints.holidaysImport, { method: "POST", body: JSON.stringify(body) }),
  saturdayModes: (month: string, signal?: AbortSignal) =>
    client().request<SaturdayModeView[]>(withQuery(endpoints.saturdayModes, { month }), { signal, cache: "no-store" }),
  setSaturdayMode: (date: string, mode: SaturdayMode) =>
    client().request<SaturdayModeView>(endpoints.saturdayMode(date), { method: "PUT", body: JSON.stringify({ mode }) }),
  remoteRules: (schoolId: string, signal?: AbortSignal) =>
    client().request<RemoteRuleConfig[]>(withQuery(endpoints.remoteRules, { schoolId }), { signal, cache: "no-store" }),
  saveRemoteRule: (id: string | undefined, body: RemoteRuleCommand) =>
    client().request<RemoteRuleConfig>(id ? endpoints.remoteRule(id) : endpoints.remoteRules, { method: id ? "PUT" : "POST", body: JSON.stringify(body) }),
  deleteRemoteRule: (id: string) => client().request<void>(endpoints.remoteRule(id), { method: "DELETE" }),
};
