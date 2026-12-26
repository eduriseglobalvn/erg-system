import { useQuery } from "@tanstack/react-query";

import type { TierKey } from "@/domain/student-tier/tiers";
import { todayInput } from "@/domain/formatters/format-date";
import { classLeaderboardKeys, loadStudentClassLeaderboard } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { loadMyPet, studentPetKeys } from "@/features/elearning/student-pet/api/student-pet-api";
import { loadMyRank, studentRankKeys } from "@/features/elearning/student-tier/api/student-tier-api";
import { asTier, rankStatusLabel } from "@/features/elearning/student-tier/tier-format";

export type StudentSidebarData = {
  /** Null when the rank did not load. */
  tier: TierKey | null;
  /** Top 10 of the grade: shows Thách đấu in place of Cao thủ. */
  challenger: boolean;
  grandmaster: boolean;
  division: number | null;
  /** Rank chip: "Đồng 2 · 45 XP", or the promotion series; null when the rank did not load. */
  rankLabel: string | null;
  streakDays: number | null;
  /** Rank in the grade for the "Rank" badge. */
  rank: number | null;
  className: string;
  /** Next streak length to show in the reminder; null while today's streak is already kept. */
  streakNudge: number | null;
};

/** Reminder is for a live streak (>= 1) with nothing handed in yet today; a hand-in can leave the day's XP at 0. */
export function streakNudge(streakDays: number | null, handedInToday: boolean | null): number | null {
  return streakDays !== null && streakDays >= 1 && handedInToday === false ? streakDays + 1 : null;
}

/** Rank, XP, streak and class for the student sidebar and dock. Every part degrades to null when its query is off or fails. */
export function useStudentSidebarData({ accountId, classId, leaderboardEnabled }: { accountId: string | undefined; classId: string; leaderboardEnabled: boolean }): StudentSidebarData {
  const mine = useQuery({ enabled: Boolean(accountId), queryFn: ({ signal }) => loadMyRank(signal), queryKey: studentRankKeys.mine(accountId ?? ""), retry: false });
  const board = useQuery({
    enabled: leaderboardEnabled,
    queryFn: ({ signal }) => loadStudentClassLeaderboard(classId, "COURSE", "CLASS", signal),
    queryKey: classLeaderboardKeys.student(accountId ?? "", classId, "COURSE", "CLASS"),
    retry: false,
  });
  // The PET streak counts open days only (a weekend without work keeps it), skips pauses, and is refreshed on every hand-in.
  const pet = useQuery({ enabled: Boolean(accountId), queryFn: ({ signal }) => loadMyPet(signal), queryKey: studentPetKeys.mine(accountId ?? ""), retry: false });
  const viewer = board.data?.enabled ? board.data.entries.find((entry) => entry.isViewer) : undefined;
  const me = mine.data;
  const streakDays = pet.data ? pet.data.streak : viewer ? viewer.streakDays : null;
  // The PET lists the days with a hand-in; without it, XP earned today is the only sign.
  const handedInToday = pet.data?.streakDays ? pet.data.streakDays.includes(todayInput()) : viewer ? (viewer.xpToday ?? 0) > 0 : null;
  return {
    className: board.data?.enabled ? (board.data.className ?? "") : "",
    challenger: me?.challenger ?? false,
    grandmaster: me?.grandmaster ?? false,
    // Every student has a rank: a new one is Gỗ 4 · 0 XP.
    division: me ? (me.division ?? 4) : null,
    rank: me ? (me.gradeRank ?? null) : null,
    rankLabel: me ? rankStatusLabel(me) : null,
    streakDays,
    streakNudge: streakNudge(streakDays, handedInToday),
    tier: me ? (asTier(me.tierKey) ?? "go") : null,
  };
}
