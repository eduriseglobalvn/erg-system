// The current portal, not the back office: a teacher on /teacher has no admin session.
import { resolveCurrentPortal } from "@/platform/auth/api/auth-token-storage";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import { createApiClient } from "@/lib/api/create-api-client";
import type { components } from "@/lib/api/generated/erg-openapi";
import { withQuery } from "./timekeeping-api";

type Schemas = components["schemas"];

export type MyTeachingMonth = Schemas["MyTeachingMonth"];
export type TeachingConfirmationView = Schemas["TeachingConfirmationView"];
export type TeachingPeriodPage = Schemas["TeachingPeriodPage"];
export type TeachingMonthSheet = Schemas["TeachingMonthSheet"];
// shortcut: the three extra fields come with the backend half of ticket 501; drop the intersection once the OpenAPI contract is synced.
export type TeachingPeriodRow = Schemas["TeachingPeriodRow"] & { schoolLevel?: number | null; sessionPeriod?: number; teacherId?: string };
export type TeachingExport = Omit<Schemas["TeachingExport"], "mainPeriods" | "assistantPeriods"> & {
  mainPeriods?: readonly TeachingPeriodRow[];
  assistantPeriods?: readonly TeachingPeriodRow[];
};
export type TeachingRow = Schemas["TeachingRow"];
export type ConfirmTeachingCommand = Schemas["ConfirmTeachingCommand"];
export type ReportTeachingIssueCommand = Schemas["ReportTeachingIssueCommand"];

export type TeachingRole = "MAIN" | "ASSISTANT";

const client = () => createApiClient({ portal: resolveCurrentPortal(), auth: "required" });
const endpoints = API_ENDPOINTS.timekeeping.teaching;

/** Cong tiet day. `month` is `yyyy-MM`. The backend answers 501 until CBG B3-B8 land. */
export const timekeepingTeachingApi = {
  myMonth: (month: string, signal?: AbortSignal) =>
    client().request<MyTeachingMonth>(endpoints.myMonth(month), { signal, cache: "no-store" }),
  confirm: (month: string, body: ConfirmTeachingCommand) =>
    client().request<TeachingConfirmationView>(endpoints.confirm(month), { method: "POST", body: JSON.stringify(body) }),
  reportIssue: (month: string, body: ReportTeachingIssueCommand) =>
    client().request<TeachingConfirmationView>(endpoints.issue(month), { method: "POST", body: JSON.stringify(body) }),
  myPeriods: (month: string, role: TeachingRole, page: number, signal?: AbortSignal) =>
    client().request<TeachingPeriodPage>(withQuery(endpoints.myPeriods(month), { role, page }), { signal, cache: "no-store" }),
  adminMonth: (month: string, role: TeachingRole | undefined, signal?: AbortSignal) =>
    client().request<TeachingMonthSheet>(withQuery(endpoints.adminMonth(month), { role }), { signal, cache: "no-store" }),
  closeMonth: (month: string) => client().request<TeachingMonthSheet>(endpoints.adminMonthClose(month), { method: "POST" }),
  adminExport: (year: number, schoolId?: string, signal?: AbortSignal) =>
    client().request<TeachingExport>(withQuery(endpoints.adminExport, { year, schoolId }), { signal, cache: "no-store" }),
};

export const teachingKeys = {
  root: ["timekeeping", "teaching"] as const,
  myMonth: (month: string) => ["timekeeping", "teaching", "me", month] as const,
  myPeriods: (month: string, role: TeachingRole) => ["timekeeping", "teaching", "me", month, "periods", role] as const,
  adminMonth: (month: string, role: TeachingRole | undefined) => ["timekeeping", "teaching", "admin", "month", month, role ?? "all"] as const,
  adminExport: (year: number, schoolId?: string) => ["timekeeping", "teaching", "admin", "export", year, schoolId ?? "all"] as const,
};
