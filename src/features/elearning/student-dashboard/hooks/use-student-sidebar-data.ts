import { useQuery } from "@tanstack/react-query";

import { divisionXp, type TierKey } from "@/domain/student-tier/tiers";
import { formatDateViHcm, todayInput } from "@/domain/formatters/format-date";
import { classLeaderboardKeys, loadStudentClassLeaderboard } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { isHandedIn, opensLabel } from "@/features/elearning/student-dashboard/utils/assignment-board";
import { loadMyPet, studentPetKeys } from "@/features/elearning/student-pet/api/student-pet-api";
import { loadMyRank, studentRankKeys } from "@/features/elearning/student-tier/api/student-tier-api";
import { asTier, rankStatusLabel } from "@/features/elearning/student-tier/tier-format";
import { serverNow } from "@/lib/server-clock";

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
  /** Local days (yyyy-MM-dd) of the last 7 with a hand-in; null when the PET does not say. */
  handInDays: readonly string[] | null;
  /** XP in the current division and what fills it (no cap at Cao thủ); null when the rank did not load. */
  xp: { have: number; cap: number | null } | null;
  /** Rank in the grade for the "Rank" badge. */
  rank: number | null;
  className: string;
  /** Reminder text; null when a hand-in today would change nothing. */
  streakNudge: string | null;
};

/**
 * Reminder is for a live streak (>= 1) with nothing handed in yet today and work left whose first hand-in would count.
 * The server breaks the streak only on a Vietnam day on which unsubmitted work falls due, so only then is it "giữ chuỗi" (#342).
 */
export function streakNudge(streakDays: number | null, handedInToday: boolean | null, assignments: StudentDashboardAssignment[] | undefined, now = serverNow()): string | null {
  if (!streakDays || handedInToday !== false) return null;
  const owed = (assignments ?? []).filter((a) => !isHandedIn(a));
  if (!owed.some((a) => a.quizId && !a.closed && !(Date.parse(a.dueAt ?? "") < now) && !opensLabel(a, now))) return null;
  const today = formatDateViHcm(now);
  return owed.some((a) => formatDateViHcm(a.dueAt) === today) ? `Làm 1 bài hôm nay để giữ chuỗi ${streakDays + 1} ngày` : "Làm thêm 1 bài để tăng chuỗi";
}

/** Rank, XP, streak and class for the student sidebar and dock. Every part degrades to null when its query is off or fails. */
export function useStudentSidebarData({ accountId, assignments, classId, leaderboardEnabled }: { accountId: string | undefined; assignments: StudentDashboardAssignment[] | undefined; classId: string; leaderboardEnabled: boolean }): StudentSidebarData {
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
    handInDays: pet.data?.streakDays ?? null,
    xp: me ? { cap: divisionXp(asTier(me.tierKey) ?? "go"), have: me.lp } : null,
    // While the admin pauses the PET, a hand-in neither keeps nor grows the streak.
    streakNudge: pet.data?.paused ? null : streakNudge(streakDays, handedInToday, assignments),
    tier: me ? (asTier(me.tierKey) ?? "go") : null,
  };
}
