import { compareStudentNames } from "@/domain/school/student-name-order";
import { TIER_KEYS, tierLabel } from "@/domain/student-tier/tiers";
import type { ClassRankStudent } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { asTier, emblemOf, rankNameOf, reasonLabel } from "@/features/elearning/student-tier/tier-format";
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

/**
 * The season's deductions still standing: "Nộp vội" that a rule change paid back (RUSHED_REFUND) is not listed, nor counted.
 * A refund can be larger than its deduction (25 for 20), so what remains is priced by count, not by subtracting XP.
 */
function penaltiesOf(reasons: ClassRankStudent["weekReasons"]): string[] {
  const refund = reasons.find((reason) => reason.reason === "RUSHED_REFUND");
  return reasons
    .map((reason) => (reason.reason === "RUSHED" && refund ? { ...reason, count: reason.count - refund.count, delta: Math.round((reason.delta * (reason.count - refund.count)) / reason.count) } : reason))
    .filter((reason) => reason.count > 0 && reason.delta < 0 && !NOT_PENALTIES.has(reason.reason))
    .map((reason) => (reason.count > 1 ? `${reasonLabel(reason)} (${reason.count} lần)` : reasonLabel(reason)));
}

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
      return {
        ...student,
        place: index + 1,
        emblem: emblemOf(student.tierKey, student.challenger, student.grandmaster),
        rankName: rankNameOf(student) ?? "Chưa xếp bậc",
        streakDays: streaks.get(student.studentId) ?? 0,
        submitted: student.weekReasons.some((reason) => reason.reason === "ON_TIME" || reason.reason === "LATE"),
        promoted: student.weekMove?.kind === "PROMOTED",
        demoted: student.weekMove?.kind === "DEMOTED",
        penalties: penaltiesOf(student.weekReasons),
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
