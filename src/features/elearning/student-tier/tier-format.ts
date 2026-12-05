import { TIER_KEYS, tierLabel, type TierKey } from "@/domain/student-tier/tiers";

/** Server tier key -> TierKey; null for anything unknown. */
export function asTier(key: string | null | undefined): TierKey | null {
  return (TIER_KEYS as readonly string[]).includes(key ?? "") ? (key as TierKey) : null;
}

/** School year of the frames earned now: the year of the frame for the student's current tier. */
export function currentFrameYear(frames: ReadonlyArray<{ tierKey: string; schoolYear: string | null }>, tierKey: string | null | undefined): string | undefined {
  return frames.find((f) => f.tierKey === tierKey)?.schoolYear ?? undefined;
}

/** Hand-ins that place a student with no rank yet (first season, or one never finished placing); placed students only soft-reset each season. */
export const PLACEMENT_GAMES = 3;

/** "Định vị 1/3": placement games played so far. */
export function placementLabel(placementRemaining: number): string {
  return `Định vị ${PLACEMENT_GAMES - placementRemaining}/${PLACEMENT_GAMES}`;
}

/** "Bạc 3 · 47 LP"; Cao thủ shows its uncapped LP the same way. */
export function rankLpLabel(tier: TierKey, division: number | null | undefined, lp: number): string {
  return `${tierLabel(tier, division)} · ${lp} LP`;
}

/** Share of the 100 LP needed for the next division, 0..1. */
export function lpProgress(lp: number): number {
  return Math.min(1, Math.max(0, lp / 100));
}

/** Where 100 LP takes the student: the next division up, or division 4 of the next tier (Kim cương 1 -> Cao thủ). */
export function nextRankStep(tier: TierKey, division: number | null | undefined): { tier: TierKey; division: number | null } | null {
  if (tier === "ct") return null;
  // Every tier below Cao thủ has a division; a missing one reads as the lowest (4) rather than as Cao thủ.
  const at = division ?? 4;
  if (at > 1) return { tier, division: at - 1 };
  const next = TIER_KEYS[TIER_KEYS.indexOf(tier) + 1];
  return { tier: next, division: next === "ct" ? null : 4 };
}

/** +17 -> "+17", -20 -> "−20" (true minus sign), 0 -> "0". */
export function formatLpDelta(delta: number): string {
  return delta > 0 ? `+${delta}` : delta < 0 ? `−${Math.abs(delta)}` : "0";
}

const REASON_NAMES: Record<string, string> = {
  SUBMIT: "Điểm bài",
  LOW_SCORE: "Điểm thấp",
  LATE: "Nộp trễ",
  RUSHED: "Nộp bừa",
  MISSED: "Bỏ bài",
  PET_BONUS: "Thưởng PET",
  PLACEMENT: "Định vị",
  SEASON_RESET: "Sang mùa mới",
};

/** Chip text for one LP reason: "Nộp trễ −20". */
export function reasonLabel(reason: { reason: string; delta: number }): string {
  const name = REASON_NAMES[reason.reason] ?? reason.reason;
  return reason.delta === 0 ? name : `${name} ${formatLpDelta(reason.delta)}`;
}

/**
 * LP changes the student has not been told about yet. `changes` is newest first; `lastSeenId` is the newest one already
 * shown. With nothing stored (first visit) nothing is new, so old history does not flood the screen with toasts.
 */
export function unseenChanges<T extends { id: string }>(changes: readonly T[], lastSeenId: string | null): T[] {
  if (lastSeenId === null) return [];
  const seenAt = changes.findIndex((change) => change.id === lastSeenId);
  return seenAt === -1 ? [...changes] : changes.slice(0, seenAt);
}
