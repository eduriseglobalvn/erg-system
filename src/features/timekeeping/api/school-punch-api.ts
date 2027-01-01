import { getBackOfficePortal } from "@/lib/api-client";
import { SCHOOL_PUNCH_ADMIN_ENDPOINTS } from "@/lib/api/school-punch-endpoints";
import { createApiClient } from "@/lib/api/create-api-client";
import { withQuery } from "./timekeeping-api";
import type { SchoolAssignment, SchoolAssignmentCommand, SchoolCandidate, SchoolPeriodOptions, SchoolPunchRows } from "./timekeeping-types";

const client = () => createApiClient({ portal: getBackOfficePortal(), auth: "required" });
const endpoints = SCHOOL_PUNCH_ADMIN_ENDPOINTS;

export const schoolPunchApi = {
  rows: (params: { date: string; schoolId?: string }, signal?: AbortSignal) =>
    client().request<SchoolPunchRows>(withQuery(endpoints.schoolPunches, params), { signal, cache: "no-store" }),
  assignments: (params: { schoolId?: string }, signal?: AbortSignal) =>
    client().request<SchoolAssignment[]>(withQuery(endpoints.schoolAssignments, params), { signal, cache: "no-store" }),
  save: (id: string | undefined, body: SchoolAssignmentCommand) =>
    client().request<SchoolAssignment>(id ? endpoints.schoolAssignment(id) : endpoints.schoolAssignments, { method: id ? "PUT" : "POST", body: JSON.stringify(body) }),
  stop: (id: string) => client().request<SchoolAssignment>(endpoints.schoolAssignmentStop(id), { method: "POST" }),
  candidates: (schoolId: string, signal?: AbortSignal) =>
    client().request<SchoolCandidate[]>(withQuery(endpoints.schoolAssignmentCandidates, { schoolId }), { signal, cache: "no-store" }),
  periodOptions: (params: { userId: string; schoolId: string; from?: string }, signal?: AbortSignal) =>
    client().request<SchoolPeriodOptions>(withQuery(endpoints.schoolAssignmentPeriodOptions, params), { signal, cache: "no-store" }),
};
