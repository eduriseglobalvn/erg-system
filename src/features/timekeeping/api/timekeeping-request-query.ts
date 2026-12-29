import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";

import { QUERY_POLICIES } from "@/lib/query-policy";
import { timekeepingApi } from "./timekeeping-api";
import { timekeepingKeys } from "./timekeeping-query";
import type { DayDetailView, RequestCommand, RequestView } from "./timekeeping-types";

export type LeavePreviewParams = { from: string; to: string; kind: string; part: string };

/** Newest first; one page of 50 is the backend cap, enough for a teacher's own requests. */
export function useMyRequests(status?: string) {
  return useQuery({
    queryKey: timekeepingKeys.myRequests(status),
    queryFn: ({ signal }) => timekeepingApi.myRequests({ status, size: 50 }, signal),
    staleTime: QUERY_POLICIES.transactional.staleTime,
    gcTime: QUERY_POLICIES.transactional.gcTime,
  });
}

export function useRequest(id: string | undefined) {
  return useQuery({
    queryKey: timekeepingKeys.request(id ?? ""),
    queryFn: ({ signal }) => timekeepingApi.request(id as string, signal),
    enabled: Boolean(id),
    staleTime: 0,
    gcTime: QUERY_POLICIES.transactional.gcTime,
  });
}

/** Leave days and balance as the server computes them; a changed key drops the in-flight request of the old one. */
export function useLeavePreview(params: LeavePreviewParams | null) {
  return useQuery({
    queryKey: ["timekeeping", "requests", "preview-leave", params] as const,
    queryFn: ({ signal }) => timekeepingApi.previewLeave(params as LeavePreviewParams, signal),
    enabled: params !== null,
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 0,
    gcTime: QUERY_POLICIES.sensitive.gcTime,
  });
}

export function useExplanationContext(date: string | undefined) {
  return useQuery({
    queryKey: ["timekeeping", "requests", "explanation-context", date ?? ""] as const,
    queryFn: ({ signal }) => timekeepingApi.explanationContext(date as string, signal),
    enabled: Boolean(date),
    retry: false,
    staleTime: 0,
    gcTime: QUERY_POLICIES.sensitive.gcTime,
  });
}

/**
 * Save a request and optionally send it. A draft that was saved but not sent (e.g. the send was refused for balance)
 * is updated, not duplicated, on the next try. Editing a pending request saves a new draft and asks the server to put it in the
 * place of the old one while sending: the old request keeps waiting for its approver until the new one is accepted, and saving
 * only a draft leaves it untouched. `form` (the leave form picked in the page) is uploaded to the draft before it is sent.
 */
export function useSaveRequest(editing?: RequestView) {
  const queryClient = useQueryClient();
  const draftId = useRef(editing?.status === "DRAFT" ? editing.id : undefined);
  return useMutation({
    networkMode: "always",
    retry: false,
    meta: { silent: true }, // the form shows the failure inline
    mutationFn: async ({ command, send, form, approver }: { command: RequestCommand; send: boolean; form?: File | null; approver?: string }): Promise<RequestView> => {
      const saved = draftId.current ? await timekeepingApi.updateRequest(draftId.current, command) : await timekeepingApi.createRequest(command);
      draftId.current = saved.id;
      if (form) await timekeepingApi.attachRequestForm(saved.id as string, form);
      return send ? timekeepingApi.submitRequest(saved.id as string, editing?.status === "PENDING" ? editing.id : undefined, approver) : saved;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: timekeepingKeys.root }),
  });
}

/** The teacher's PENDING explanation for `date`, if any. `loading` is true until the list answered (or failed, then no request is known). */
export function usePendingExplanation(date: string | undefined) {
  const { data, isPending } = useMyRequests("PENDING");
  return { loading: isPending, request: data?.items?.find((r) => r.type === "EXPLANATION" && r.workDate === date) };
}

/**
 * What the teacher already explained of a late or early `date`, pending or approved. The server puts the late arrival in
 * `proposedIn` and the early leave in `proposedOut` when the explanation is sent.
 */
export function useTimingExplanation(date: string | undefined) {
  const pending = useMyRequests("PENDING");
  const approved = useMyRequests("APPROVED");
  const sent = [...(pending.data?.items ?? []), ...(approved.data?.items ?? [])]
    .filter((r) => r.type === "EXPLANATION" && r.workDate === date && !r.explanationReason);
  return {
    loading: pending.isPending || approved.isPending,
    sent,
    openMinutes: (day: DayDetailView | undefined) => ({
      late: sent.some((r) => r.proposedIn) ? 0 : day?.lateMinutes ?? 0,
      early: sent.some((r) => r.proposedOut) ? 0 : day?.earlyMinutes ?? 0,
    }),
  };
}

export function useCancelRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (id: string) => timekeepingApi.cancelRequest(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: timekeepingKeys.root }),
  });
}

export function useRemindRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (id: string) => timekeepingApi.remindRequest(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: timekeepingKeys.root }),
  });
}
