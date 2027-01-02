import { useQuery } from "@tanstack/react-query";

import type { GraphQlPortal } from "@/lib/graphql-client";

import { chatKeys, loadReports, loadSanctions } from "./chat-api";

/** The open reports a support worker sees. shortcut: nothing pushes new ones to staff; poll until a support topic exists. */
export function useStaffReports(pollMs: number, enabled = true) {
  return useQuery({ enabled, meta: { silent: true }, queryKey: chatKeys.reports, queryFn: ({ signal }) => loadReports("lcms", true, signal), refetchInterval: pollMs });
}

/** The students locked out of chat right now. */
export function useActiveChatLocks(portal: GraphQlPortal) {
  return useQuery({ meta: { silent: true }, queryKey: chatKeys.sanctions(true), queryFn: ({ signal }) => loadSanctions(portal, true, signal) });
}
