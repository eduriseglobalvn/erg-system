import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { schoolManagementQueryKeys } from "@/features/lcms/school-management/api/school-api/query-keys";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { timekeepingAdminApi as api } from "./timekeeping-admin-api";
import { timekeepingKeys } from "./timekeeping-query";
import { teachingCalendarQueryKeys } from "@/features/teaching-calendar/api/teaching-calendar-query-keys";
import { timekeepingErrorCode, type CompanySettings, type CompanySettingsCommand, type HolidayCommand, type HolidayImportRow, type RemoteRuleCommand, type SaturdayMode, type ShiftCommand, type SiteCommand } from "./timekeeping-types";

export const configRoot = [...timekeepingKeys.root, "admin", "config"] as const;
const keys = {
  company: () => [...configRoot, "company"] as const,
  sites: (schoolId: string) => [...configRoot, "sites", schoolId] as const,
  holidays: (year: number) => [...configRoot, "holidays", year] as const,
  holidayImport: (year: number) => [...configRoot, "holiday-import", year] as const,
  saturdayModes: (month: string) => [...configRoot, "saturday-modes", month] as const,
  remote: (schoolId: string) => [...configRoot, "remote", schoolId] as const,
};

// Configuration is small and edited rarely; every read starts fresh and is never persisted.
const fresh = { staleTime: QUERY_POLICIES.sensitive.staleTime, gcTime: QUERY_POLICIES.sensitive.gcTime };

export const useSites = (schoolId: string) =>
  useQuery({ queryKey: keys.sites(schoolId), queryFn: ({ signal }) => api.sites(schoolId, signal), enabled: Boolean(schoolId), ...fresh });
/** Company policy and shifts; 403 for a manager of single schools, so a page that can do without them turns it off. */
export const useCompanySettings = (enabled = true) =>
  useQuery({ enabled, queryKey: keys.company(), queryFn: ({ signal }) => api.companySettings(signal), retry: false, ...fresh });
export const useHolidays = (year: number) =>
  useQuery({ queryKey: keys.holidays(year), queryFn: ({ signal }) => api.holidays(year, signal), ...fresh });
export const useSaturdayModes = (month: string) =>
  useQuery({ queryKey: keys.saturdayModes(month), queryFn: ({ signal }) => api.saturdayModes(month, signal), ...fresh });
/** Preview of the yearly import; `file` is an .ics the user picked (it is part of the key, so a new file re-runs it). */
export const useHolidayImportPreview = (year: number, file: File | undefined, enabled: boolean) =>
  useQuery({ queryKey: [...keys.holidayImport(year), file?.name ?? "", file?.size ?? 0, file?.lastModified ?? 0], queryFn: () => api.holidayImportPreview(year, file), enabled, ...fresh });
export const useRemoteRules = (schoolId: string) =>
  useQuery({ queryKey: keys.remote(schoolId), queryFn: ({ signal }) => api.remoteRules(schoolId, signal), enabled: Boolean(schoolId), ...fresh });

/** Errors (400 range, 409 overlap / locked month) are shown by the caller next to the form, so the global toast is silenced. */
function useConfigMutation<TVars, TResult>(mutationFn: (vars: TVars) => Promise<TResult>, handlers: { onSuccess?: (result: TResult) => unknown; onError?: (error: unknown) => unknown } = {}) {
  const queryClient = useQueryClient();
  const reload = () => queryClient.invalidateQueries({ queryKey: configRoot });
  return useMutation({ meta: { silent: true }, mutationFn, onSuccess: handlers.onSuccess ?? reload, onError: handlers.onError });
}

/** The shift id was replaced by an edit elsewhere: the list on screen is out of date. */
export const isShiftReplaced = (error: unknown) => timekeepingErrorCode(error) === "SHIFT_REPLACED";

type WithId<T> = { id?: string; body: T };

/** The school form shows the main site: its data is reloaded with the site lists. */
function useSiteMutation<TVars, TResult>(mutationFn: (vars: TVars) => Promise<TResult>) {
  const client = useQueryClient();
  const reload = () => Promise.all([configRoot, schoolManagementQueryKeys.all].map((queryKey) => client.invalidateQueries({ queryKey })));
  return useConfigMutation(mutationFn, { onSuccess: reload });
}
export const useSaveSite = () => useSiteMutation(({ id, body }: WithId<SiteCommand>) => api.saveSite(id, body));
export const useDeleteSite = () => useSiteMutation((id: string) => api.deleteSite(id));
/** Screens computed from shifts and policy: they would show the old numbers until their cache goes stale. */
const refreshWorkViews = (client: QueryClient) =>
  Promise.all([timekeepingKeys.today, timekeepingKeys.months, timekeepingKeys.adminTimesheets].map((queryKey) => client.invalidateQueries({ queryKey })));

export function useSaveShift() {
  const client = useQueryClient();
  const save = ({ id, body }: WithId<ShiftCommand>) => api.saveShift(id, body);
  const reload = () => client.invalidateQueries({ queryKey: configRoot });
  return useConfigMutation(save, {
    onSuccess: () => Promise.all([reload(), refreshWorkViews(client)]),
    onError: (error) => (isShiftReplaced(error) ? reload() : undefined),
  });
}
/** The answer is the whole settings: it goes straight to the cache, so a failing follow-up read cannot bring the old numbers back. */
export function useSaveCompanySettings() {
  const client = useQueryClient();
  return useConfigMutation((body: CompanySettingsCommand) => api.saveCompanySettings(body), { onSuccess: async (saved: CompanySettings) => {
    // A read started before the save would land after it with the old numbers and version.
    await client.cancelQueries({ queryKey: keys.company() });
    client.setQueryData(keys.company(), saved);
    return refreshWorkViews(client);
  } });
}

/** A day off changes the teaching periods and the timesheet, so those lists are refetched too. */
function useHolidayMutation<TVars, TResult>(mutationFn: (vars: TVars) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn,
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: configRoot }),
      queryClient.invalidateQueries({ queryKey: teachingCalendarQueryKeys.root }),
      queryClient.invalidateQueries({ queryKey: timekeepingKeys.root }),
    ]),
  });
}

export const useCreateHoliday = () => useHolidayMutation((body: HolidayCommand) => api.createHoliday(body));
export const useUpdateHoliday = () => useHolidayMutation(({ id, body }: { id: string; body: HolidayCommand }) => api.updateHoliday(id, body));
export const useDeleteHoliday = () => useHolidayMutation((id: string) => api.deleteHoliday(id));
export const useImportHolidays = () => useHolidayMutation((body: { rows: HolidayImportRow[]; confirmPast?: boolean }) => api.importHolidays(body));
export const useSetSaturdayMode = () => useHolidayMutation(({ date, mode }: { date: string; mode: SaturdayMode }) => api.setSaturdayMode(date, mode));
export const useSaveRemoteRule = () => useConfigMutation(({ id, body }: WithId<RemoteRuleCommand>) => api.saveRemoteRule(id, body));
export const useDeleteRemoteRule = () => useConfigMutation((id: string) => api.deleteRemoteRule(id));
