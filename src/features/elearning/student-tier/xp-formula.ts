import { TIER_KEYS, TIER_NAMES, TIER_XP_PCT, formatViNumber } from "@/domain/student-tier/tiers";
import type { RankLpChange } from "@/features/elearning/student-tier/api/student-tier-api";
import { formatLpDelta } from "@/features/elearning/student-tier/tier-format";

// Rank v3 starts at midnight of 22/12/2026 in Vietnam (erg-spring RankEngine.V3_START): no retry share, no tier multiplier.
const V3_START = Date.parse("2026-12-21T17:00:00Z");

const PART_NAMES: Record<string, string> = { SPEED: "làm nhanh", ON_TIME: "đúng hạn", PET_BONUS: "PET", LATE: "nộp trễ", RUSHED: "nộp vội" };

/** "bậc Bạc ×1,35"; Kim cương and Cao thủ share one percent, so the tier after the hand-in tells them apart. */
function tierStep(pct: number, tierKey: string | null | undefined) {
  const tier = pct === TIER_XP_PCT.ct ? (tierKey === "ct" ? "ct" : "kc") : TIER_KEYS.find((key) => TIER_XP_PCT[key] === pct);
  return `bậc ${tier ? `${TIER_NAMES[tier]} ` : ""}×${formatViNumber(pct / 100)}`;
}

/**
 * How the server got the XP of one hand-in, step by step in the order of erg-spring RankEngine.apply:
 * "Đúng 8/10: 80 + đúng hạn 20 = 100 → lần 2 ×80% = 80 → bậc Bạc ×1,35 = 108 XP"; from 22/12/2026 "Đúng 18/22: 143 (phần chênh lệch so với lần tốt nhất) + đúng hạn 20 = 163 XP". Null for rows that are not a hand-in.
 */
export function xpFormula(change: RankLpChange): string | null {
  const of = (name: string) => change.reasons.find((reason) => reason.reason === name)?.delta;
  const practice = change.kind === "PRACTICE";
  const answers = change.questionCount ? `${practice ? "Tự ôn đúng" : "Đúng"} ${change.correctCount ?? 0}/${change.questionCount}` : practice ? "Tự ôn" : "Làm đúng";
  if (of("NOT_BETTER") !== undefined) return `${answers}: không cao hơn lần tốt nhất${practice ? " trong ngày" : ""} nên không cộng XP`;
  const main = of("ACCURACY") ?? of("PRACTICE");
  if (main === undefined) return null;
  // A hand-graded or partly right answer counts by its points, so the XP can be above the share of right answers.
  const v3 = Date.parse(change.at) >= V3_START;
  const byScore = !v3 && !practice && change.questionCount && main > Math.round((100 * (change.correctCount ?? 0)) / change.questionCount) ? " (tính theo điểm)" : "";

  const retried = of("REDO") !== undefined;
  const penalties = ["LATE", "RUSHED"].filter((name) => of(name) !== undefined);
  const parts = ["SPEED", "ON_TIME", "PET_BONUS", ...(retried ? penalties : [])].filter((name) => of(name) !== undefined);
  let total = main;
  let text = `${answers}${byScore}: ${main}`;
  if (v3) text += change.correctCount !== null && change.correctCount === change.questionCount ? " (phần chênh lệch so với lần tốt nhất, đạt 100% được cộng full một lần)" : " (phần chênh lệch so với lần tốt nhất)";
  for (const name of parts) {
    const delta = of(name) ?? 0;
    total += delta;
    text += ` ${delta < 0 ? "−" : "+"} ${PART_NAMES[name]} ${Math.abs(delta)}`;
  }
  if (parts.length) text += ` = ${total}`;
  const step = (name: string, label: string) => {
    const delta = of(name);
    if (delta === undefined) return;
    total += delta;
    text += ` → ${label} = ${total}`;
  };
  if (!v3) step("REDO", change.run && change.retryPct ? `lần ${change.run} ×${change.retryPct}%` : "làm lại ×90%");
  if (!v3) step("TIER_BONUS", tierStep(change.tierPct ?? 100, change.tierKey));
  if (!retried) for (const name of penalties) step(name, `${PART_NAMES[name]} ${formatLpDelta(of(name) ?? 0)}`);
  step("DAILY_CAP", "chạm mức tối đa mỗi ngày");
  step("EVENT_BONUS", "sự kiện nhân XP");
  return `${text} XP`;
}
