import { compareStudentNames } from "@/domain/school/student-name-order";
import { RANK_NAMES, TIER_KEYS, tierLabel } from "@/domain/student-tier/tiers";
import type { ClassRankStudent } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { asTier, emblemOf, reasonLabel } from "@/features/elearning/student-tier/tier-format";
import type { CrestKey as RankEmblemTier } from "@/themes/erg-tier-crest-tokens";

/** Negative parts of a calculation that still ends at 0 or more: the retry share of a hand-in before 22/12/2026 (REDO) and the self-practice day limit. */
const NOT_PENALTIES = new Set(["REDO", "DAILY_CAP"]);

export type ClassRankRow = ClassRankStudent & {
  place: number;
  emblem: RankEmblemTier | null;
  rankName: string;
  streakDays: number;
  submitted: boolean;
  promoted: boolean;
  demoted: boolean;
  penalties: string[];
};

/** Higher is better: tier, then grade seat (Thách đấu, Đại cao thủ), then division (1 beats 4); unranked last. */
function ladder(student: ClassRankStudent) {
  const tier = asTier(student.tierKey);
  return tier ? TIER_KEYS.indexOf(tier) * 10 + (student.challenger ? 6 : student.grandmaster ? 5 : 0) + (4 - (student.division ?? 4)) : -1;
}

export function moveLabel(move: NonNullable<ClassRankStudent["weekMove"]>) {
  const to = asTier(move.toKey);
  const name = to ? tierLabel(to, move.toDivision) : "";
  return move.kind === "DEMOTED" ? `Tụt xuống ${name}` : `Lên ${name}`;
}

/**
 * Teacher rank view (design RankV2Teacher): the class ordered by tier and XP, with this week's moves and penalties.
 * A hand-in always writes ON_TIME or LATE, so a week without either means nothing was handed in.
 */
export function classRankRows(students: readonly ClassRankStudent[], streaks: ReadonlyMap<string, number>): ClassRankRow[] {
  return [...students]
    .sort((a, b) => ladder(b) - ladder(a) || b.lp - a.lp || compareStudentNames(a.name, b.name))
    .map((student, index) => {
      const tier = asTier(student.tierKey);
      return {
        ...student,
        place: index + 1,
        emblem: emblemOf(student.tierKey, student.challenger, student.grandmaster),
        rankName: student.challenger ? RANK_NAMES.td : student.grandmaster ? RANK_NAMES.dct : tier ? tierLabel(tier, student.division) : "Chưa xếp bậc",
        streakDays: streaks.get(student.studentId) ?? 0,
        submitted: student.weekReasons.some((reason) => reason.reason === "ON_TIME" || reason.reason === "LATE"),
        promoted: student.weekMove?.kind === "PROMOTED",
        demoted: student.weekMove?.kind === "DEMOTED",
        penalties: student.weekReasons.filter((reason) => reason.delta < 0 && !NOT_PENALTIES.has(reason.reason)).map((reason) => (reason.count > 1 ? `${reasonLabel(reason)} (${reason.count} lần)` : reasonLabel(reason))),
      };
    });
}

/** "Cả lớp đang ở bậc nào": students per emblem, highest first; unranked students under `null`. */
export function tierDistribution(rows: readonly ClassRankRow[]) {
  const counts = new Map<RankEmblemTier | null, number>();
  for (const row of rows) counts.set(row.emblem, (counts.get(row.emblem) ?? 0) + 1);
  const order: (RankEmblemTier | null)[] = ["td", "dct", ...[...TIER_KEYS].reverse(), null];
  return order.flatMap((emblem) => (counts.get(emblem) ? [{ emblem, count: counts.get(emblem) ?? 0 }] : []));
}
