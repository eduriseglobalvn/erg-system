import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { QUERY_POLICIES } from "@/lib/query-policy";
import { schoolPunchApi as api } from "./school-punch-api";
import type { SchoolAssignmentCommand } from "./timekeeping-types";
import { timekeepingKeys } from "./timekeeping-query";

const root = [...timekeepingKeys.root, "admin", "school-assignments"] as const;
const fresh = { staleTime: QUERY_POLICIES.sensitive.staleTime, gcTime: QUERY_POLICIES.sensitive.gcTime };

/** Today's rows move while people teach, so they are asked for again. */
export const useSchoolPunchRows = (date: string, schoolId: string, live: boolean) =>
  useQuery({
    queryKey: [...timekeepingKeys.root, "admin", "school-punches", date, schoolId],
    queryFn: ({ signal }) => api.rows({ date, schoolId: schoolId || undefined }, signal),
    refetchInterval: live ? 60_000 : false,
    retry: false,
    ...fresh,
  });

export const useSchoolAssignments = (schoolId: string) =>
  useQuery({ queryKey: [...root, "list", schoolId], queryFn: ({ signal }) => api.assignments({ schoolId }, signal), enabled: Boolean(schoolId), retry: false, ...fresh });
export const useSchoolCandidates = (schoolId: string) =>
  useQuery({ queryKey: [...root, "candidates", schoolId], queryFn: ({ signal }) => api.candidates(schoolId, signal), enabled: Boolean(schoolId), ...fresh });
export const useSchoolPeriodOptions = (userId: string, schoolId: string, from: string) =>
  useQuery({
    queryKey: [...root, "period-options", schoolId, userId, from],
    queryFn: ({ signal }) => api.periodOptions({ userId, schoolId, from: from || undefined }, signal),
    enabled: Boolean(userId && schoolId),
    ...fresh,
  });

/** Errors stay next to the form. Every list is refetched, after a refusal too (the row may have changed elsewhere) and because editing a started assignment answers with a new id. */
function useAssignmentMutation<TVars>(mutationFn: (vars: TVars) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({ meta: { silent: true }, mutationFn, onSettled: () => client.invalidateQueries({ queryKey: root }) });
}

export const useSaveSchoolAssignment = () => useAssignmentMutation(({ id, body }: { id?: string; body: SchoolAssignmentCommand }) => api.save(id, body));
export const useStopSchoolAssignment = () => useAssignmentMutation((id: string) => api.stop(id));
