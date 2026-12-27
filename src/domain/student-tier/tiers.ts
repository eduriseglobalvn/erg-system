// Student tiers (design H15-H18). Seat counts shown in the UI come from the server; only labels live here.
export const TIER_KEYS = ["go", "sat", "dong", "bac", "vang", "bk", "lb", "kc", "ct"] as const;
export type TierKey = (typeof TIER_KEYS)[number];

export const TIER_NAMES: Record<TierKey, string> = {
  go: "Gỗ",
  sat: "Sắt",
  dong: "Đồng",
  bac: "Bạc",
  vang: "Vàng",
  bk: "Bạch kim",
  lb: "Lục bảo",
  kc: "Kim cương",
  ct: "Cao thủ",
};

/** A tier, or a seat a Cao thủ holds in the grade: "dct" Đại cao thủ (11-50), "td" Thách đấu (top 10). */
export type RankKey = TierKey | "dct" | "td";
export const RANK_NAMES: Record<RankKey, string> = { ...TIER_NAMES, dct: "Đại cao thủ", td: "Thách đấu" };

/** XP one division of a tier takes (Rank v2, same table as RankEngine.divisionXp); Cao thủ is uncapped. */
export const TIER_DIVISION_XP: Record<Exclude<TierKey, "ct">, number> = { go: 200, sat: 300, dong: 450, bac: 700, vang: 1000, bk: 1500, lb: 2200, kc: 3000 };

/** Percent of the base XP a hand-in earns at each tier (same table as erg-spring RankEngine.TIER_PCT). */
export const TIER_XP_PCT: Record<TierKey, number> = { go: 100, sat: 110, dong: 120, bac: 135, vang: 150, bk: 175, lb: 185, kc: 200, ct: 200 };

/** XP a missed assignment takes at a tier, from 27/12/2026 (erg-spring RankTopicXp.missedXp). */
export function missedXp(key: TierKey): number {
  return TIER_XP_PCT[key];
}

export function divisionXp(key: TierKey): number | null {
  return key === "ct" ? null : TIER_DIVISION_XP[key];
}

/** Divisions of every tier but Cao thủ, lowest first (LoL style: 4 is the bottom, 1 the top). */
export const TIER_DIVISIONS = [4, 3, 2, 1] as const;

/** "Đồng 2"; Cao thủ has no divisions. */
export function tierLabel(key: TierKey, division?: number | null): string {
  return key === "ct" || division == null ? TIER_NAMES[key] : `${TIER_NAMES[key]} ${division}`;
}

const vi = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
/** 1240 -> "1.240", 7.25 -> "7,25", 6.8 -> "6,8". */
export function formatViNumber(n: number): string {
  return vi.format(n);
}
/** Score on the 10 scale from the raw score: 72.5/100 -> "7,25". */
export function scoreOutOf10(score: number, maxScore: number): string {
  return formatViNumber(Math.round((score / maxScore) * 1000) / 100);
}
