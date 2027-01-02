import { formatDateVi } from "@/domain/formatters/format-date";
import { RANK_NAMES, TIER_KEYS, divisionXp, formatViNumber, tierLabel, type RankKey, type TierKey } from "@/domain/student-tier/tiers";

/** Server tier key -> TierKey; null for anything unknown. */
export function asTier(key: string | null | undefined): TierKey | null {
  return (TIER_KEYS as readonly string[]).includes(key ?? "") ? (key as TierKey) : null;
}

/** Emblem or avatar frame of a ranked student: a grade seat ("td" top 10, "dct" 11-50) replaces the tier. Null stays null (no tier, no frame). */
export function emblemOf(key: string | null | undefined, challenger = false, grandmaster = false): RankKey | null {
  const tier = asTier(key);
  if (!tier) return null;
  return challenger ? "td" : grandmaster ? "dct" : tier;
}

type Ranked = { tierKey?: string | null; division?: number | null; challenger?: boolean; grandmaster?: boolean };

/** "Bạc 3", "Cao thủ", "Thách đấu"; null without a tier. */
export function rankNameOf({ tierKey, division, challenger, grandmaster }: Ranked): string | null {
  const tier = asTier(tierKey);
  if (!tier) return null;
  return challenger ? RANK_NAMES.td : grandmaster ? RANK_NAMES.dct : tierLabel(tier, division);
}

/** "Bạc 3 · 47 XP" of a board entry; a student without a visible tier keeps the season's XP. */
export function entryRankText(entry: Ranked & { lp?: number | null; xp: number }): string {
  const name = rankNameOf(entry);
  return name ? `${name} · ${formatViNumber(entry.lp ?? 0)} XP` : `${formatViNumber(entry.xp)} XP`;
}

/** School year of the frames earned now: the year of the frame for the student's current tier. */
export function currentFrameYear(frames: ReadonlyArray<{ tierKey: string; schoolYear: string | null }>, tierKey: string | null | undefined): string | undefined {
  return frames.find((f) => f.tierKey === tierKey)?.schoolYear ?? undefined;
}

/** "Bạc 3 · 47 XP"; Cao thủ shows its uncapped XP the same way. */
export function rankLpLabel(tier: TierKey, division: number | null | undefined, lp: number): string {
  return `${tierLabel(tier, division)} · ${lp} XP`;
}

type RankStatus = { tierKey: string | null; division?: number | null; lp: number; inSeries: boolean; seriesWins: number; seriesLosses: number; seriesGamesLeft: number };

/** Rank chip text: "Đồng 2 · 45 XP", or "Chuỗi thăng hạng 1–0, còn 2 trận" during a promotion series. A new student is Gỗ 4 · 0 XP. */
export function rankStatusLabel(rank: RankStatus): string {
  if (rank.inSeries) return `Chuỗi thăng hạng ${rank.seriesWins}–${rank.seriesLosses}, còn ${rank.seriesGamesLeft} trận`;
  return rankLpLabel(asTier(rank.tierKey) ?? "go", rank.division ?? 4, rank.lp);
}

type SeriesStatus = Omit<RankStatus, "seriesGamesLeft"> & { seriesGames: number };

/** Where a promotion series stands: the tier it leads to, wins still needed and losses that end it. More than half of its 3 or 5 games must be won. */
export function seriesProgress(rank: SeriesStatus) {
  const next = nextRankStep(asTier(rank.tierKey) ?? "go", rank.division);
  const needed = Math.floor(rank.seriesGames / 2) + 1;
  return { target: next ? tierLabel(next.tier, next.division) : "", games: rank.seriesGames, needed, winsToGo: needed - rank.seriesWins, lossesToDrop: rank.seriesGames - needed + 1 - rank.seriesLosses };
}

/** "Đã thắng 1, thua 0. Thắng thêm 1 trận là lên Lục bảo 4. Thua thêm 2 trận là rớt chuỗi, …" */
export function seriesNeedText(rank: SeriesStatus): string {
  const s = seriesProgress(rank);
  return `Đã thắng ${rank.seriesWins}, thua ${rank.seriesLosses}. Thắng thêm ${s.winsToGo} trận là lên ${s.target}. Thua thêm ${s.lossesToDrop} trận là rớt chuỗi, XP về nửa thanh.`;
}

/** Share of the tier's XP per division (200 for Gỗ … 3000 for Kim cương) needed for the next one, 0..1; Cao thủ is full. */
export function lpProgress(lp: number, tier: TierKey = "go"): number {
  const cap = divisionXp(tier);
  return cap === null ? 1 : Math.min(1, Math.max(0, lp / cap));
}

/** Where a full division of XP takes the student: the next division up, or division 4 of the next tier (from Bạch kim after a promotion series: Bạch kim -> Lục bảo -> Kim cương -> Cao thủ). */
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
  ACCURACY: "Làm đúng",
  SPEED: "Làm nhanh",
  ON_TIME: "Nộp đúng hạn",
  LATE: "Nộp trễ",
  RUSHED: "Nộp vội",
  MISSED: "Bỏ bài",
  REDO: "Làm lại: giảm",
  TIER_BONUS: "Thưởng theo bậc",
  DAILY_CAP: "Quá mức tối đa mỗi ngày",
  LOW_ACCURACY: "Sai quá nửa số câu: 0 XP",
  NOT_BETTER: "Không cao hơn lần tốt nhất",
  RULES_V2: "Đổi sang luật XP mới: giữ nguyên bậc và cấp",
  PET_BONUS: "Thưởng PET",
  PRACTICE: "Tự ôn",
  PRACTICE_REST: "Tự ôn: phần chưa cộng do chạm mức ngày",
  PRACTICE_FULL: "Tự ôn: thưởng 100% đầu tiên trong tuần",
  BONUS_90: "Thưởng đạt từ 90%",
  RUSHED_REFUND: "Hoàn XP nộp vội (đổi luật)",
  SEASON_RESET: "Sang mùa mới",
  EVENT_BONUS: "Sự kiện nhân XP",
  PLACEMENT_WIN: "Thắng bài xếp hạng",
  PLACEMENT_LOSS: "Thua bài xếp hạng",
  PLACEMENT: "Xếp hạng đầu mùa",
  PLACEMENT_DONE: "Kết quả xếp hạng đầu mùa",
  RULES: "Điều chỉnh do đổi luật",
  LB_ADDED: "Thêm bậc Lục bảo: giữ nguyên cấp và XP",
  REDO_BACKFILL: "Bù XP làm lại (đổi luật)",
  SERIES_WIN: "Trận thắng của chuỗi thăng hạng",
  SERIES_LOSS: "Trận thua của chuỗi thăng hạng",
  SERIES_BACKFILL: "Bù XP chuỗi thăng hạng",
  SERIES_CANCEL: "Giáo viên huỷ chuỗi thăng hạng",
  SERIES_MANUAL_CANCEL: "Giáo viên huỷ chuỗi thăng hạng",
  SERIES_MANUAL_WIN: "Giáo viên tính một trận thắng",
};

/** "+120 XP bù · Bài 3 · 18/12/2026" for a SERIES_BACKFILL row; N is the delta of that reason, not a total. Null for any other row. */
export function seriesBackfillLabel(change: { kind: string; reasons: ReadonlyArray<{ reason: string; delta: number }>; assignmentTitle?: string | null; at: string }): string | null {
  const credit = change.kind === "SERIES_BACKFILL" ? change.reasons.find((reason) => reason.reason === "SERIES_BACKFILL") : undefined;
  if (!credit) return null;
  return [`${formatLpDelta(credit.delta)} XP bù`, change.assignmentTitle, formatDateVi(change.at)].filter(Boolean).join(" · ");
}

/** Chip text for one XP reason: "Nộp trễ −20". */
export function reasonLabel(reason: { reason: string; delta: number }): string {
  // A reset takes the XP left in the old season: say so, never a silent drop.
  const name = reason.reason === "SEASON_RESET" && reason.delta < 0 ? "Reset mùa: trừ XP" : REASON_NAMES[reason.reason] ?? reason.reason;
  return reason.delta === 0 ? name : `${name} ${formatLpDelta(reason.delta)}`;
}

/**
 * XP changes the student has not been told about yet. `changes` is newest first; `lastSeenId` is the newest one already
 * shown. With nothing stored (first visit) nothing is new, so old history does not flood the screen with toasts.
 */
export function unseenChanges<T extends { id: string }>(changes: readonly T[], lastSeenId: string | null): T[] {
  if (lastSeenId === null) return [];
  const seenAt = changes.findIndex((change) => change.id === lastSeenId);
  return seenAt === -1 ? [...changes] : changes.slice(0, seenAt);
}
