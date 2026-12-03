import { useQuery } from "@tanstack/react-query";

import type { TierKey } from "@/domain/student-tier/tiers";
import { classLeaderboardKeys, loadStudentClassLeaderboard } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { loadMyRank, studentRankKeys } from "@/features/elearning/student-tier/api/student-tier-api";
import { asTier } from "@/features/elearning/student-tier/tier-format";

export type StudentSidebarData = {
  /** Null while placing or when the rank did not load. */
  tier: TierKey | null;
  division: number | null;
  /** "47 LP"; null hides the chip. */
  lp: number | null;
  /** Placement games left (shows "Định vị x/3"); null when the rank did not load. */
  placementRemaining: number | null;
  streakDays: number | null;
  /** Rank in the grade for the "Rank" badge. */
  rank: number | null;
  className: string;
  /** Next streak length to show in the reminder; null while today's streak is already kept. */
  streakNudge: number | null;
};

/** Reminder is for a live streak (>= 1) with no XP earned yet today. */
export function streakNudge(streakDays: number | null, xpToday: number | null): number | null {
  return streakDays !== null && streakDays >= 1 && xpToday === 0 ? streakDays + 1 : null;
}

/** Rank, LP, streak and class for the student sidebar and dock. Every part degrades to null when its query is off or fails. */
export function useStudentSidebarData({ accountId, classId, leaderboardEnabled }: { accountId: string | undefined; classId: string; leaderboardEnabled: boolean }): StudentSidebarData {
  const mine = useQuery({ enabled: Boolean(accountId), queryFn: ({ signal }) => loadMyRank(signal), queryKey: studentRankKeys.mine(accountId ?? ""), retry: false });
  const board = useQuery({
    enabled: leaderboardEnabled,
    queryFn: ({ signal }) => loadStudentClassLeaderboard(classId, "WEEK", "CLASS", signal),
    queryKey: classLeaderboardKeys.student(accountId ?? "", classId, "WEEK", "CLASS"),
    retry: false,
  });
  const viewer = board.data?.enabled ? board.data.entries.find((entry) => entry.isViewer) : undefined;
  const me = mine.data;
  const ranked = me?.placementRemaining === 0;
  const streakDays = viewer ? viewer.streakDays : null;
  return {
    className: board.data?.enabled ? (board.data.className ?? "") : "",
    division: ranked ? (me.division ?? null) : null,
    lp: ranked ? me.lp : null,
    placementRemaining: me ? me.placementRemaining : null,
    rank: ranked ? (me.gradeRank ?? null) : null,
    streakDays,
    streakNudge: streakNudge(streakDays, viewer ? viewer.xpToday : null),
    tier: ranked ? asTier(me.tierKey) : null,
  };
}
