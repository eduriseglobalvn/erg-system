import { useQuery } from "@tanstack/react-query";

import { classLeaderboardKeys, loadRankSettings } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import type { GraphQlPortal } from "@/lib/graphql-client";

/** The pause, XP events and resets the admin set. */
export function useRankSettings(portal: GraphQlPortal, enabled = true) {
  return useQuery({ enabled, queryKey: classLeaderboardKeys.settings(portal), queryFn: ({ signal }) => loadRankSettings(portal, signal), retry: false });
}
