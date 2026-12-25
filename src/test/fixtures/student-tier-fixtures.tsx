import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { TIER_KEYS } from "@/domain/student-tier/tiers";
import type { MyFrames, MyRank, RankBoardEntry, RankMove } from "@/features/elearning/student-tier/api/student-tier-api";

const SEASON = { key: "2026-2027", label: "Mùa 2026–2027", startsOn: "2026-09-01", endsOn: "2027-08-31" };

/** The design's sample student: Minh Anh, Bạc 3 · 47 XP, #12 / 128 in the grade, shield for 2 more hand-ins. */
export const RANKED: MyRank = {
  tierKey: "bac",
  division: 3,
  lp: 47,
  inSeries: false,
  seriesWins: 0,
  seriesLosses: 0,
  seriesGamesLeft: 0, seriesGames: 3,
  challenger: false, grandmaster: false,
  gradeRank: 12,
  gradeSize: 128,
  shieldRemaining: 2,
  placementRemaining: 0,
  placementWins: 0,
  nextReset: null,
  events: [],
  paused: false,
  season: SEASON,
  recentChanges: [
    { id: "c3", delta: 17, reasons: [{ reason: "ACCURACY", delta: 17 }], assignmentId: "a3", assignmentTitle: "Phân số và số thập phân", at: "2026-11-20T08:00:00Z", lpAfter: 47, tierKey: "bac", division: 3, kind: "SUBMIT", run: null, correctCount: null, questionCount: null, retryPct: null, tierPct: null },
    { id: "c2", delta: -30, reasons: [{ reason: "RUSHED", delta: -10 }, { reason: "LATE", delta: -20 }], assignmentId: "a2", assignmentTitle: "Hình học không gian", at: "2026-11-18T08:00:00Z", lpAfter: 30, tierKey: "bac", division: 3, kind: "SUBMIT", run: null, correctCount: null, questionCount: null, retryPct: null, tierPct: null },
    { id: "c1", delta: -50, reasons: [{ reason: "MISSED", delta: -50 }], assignmentId: "a1", assignmentTitle: null, at: "2026-11-15T08:00:00Z", lpAfter: 60, tierKey: "bac", division: 3, kind: "SUBMIT", run: null, correctCount: null, questionCount: null, retryPct: null, tierPct: null },
  ],
  pendingMove: null,
};

/** A new student: everyone starts at Gỗ 4 with 0 XP. */
export const NEW_STUDENT: MyRank = { ...RANKED, tierKey: "go", division: 4, lp: 0, gradeRank: null, shieldRemaining: 0, recentChanges: [] };

/** Đồng 1 at 100 XP, one win into the promotion series. */
export const IN_SERIES: MyRank = { ...RANKED, tierKey: "dong", division: 1, lp: 100, inSeries: true, seriesWins: 1, seriesLosses: 0, seriesGamesLeft: 2, shieldRemaining: 0 };

/** Cao thủ in the grade's top 10 XP. */
export const CHALLENGER: MyRank = { ...RANKED, tierKey: "ct", division: null, lp: 312, challenger: true, grandmaster: false, gradeRank: 3, shieldRemaining: 0 };

export const PROMOTED: RankMove = { id: "m1", kind: "PROMOTED", fromKey: "dong", fromDivision: 1, toKey: "bac", toDivision: 4, at: "2026-11-20T08:00:00Z" };

export const RANK_BOARD: RankBoardEntry[] = [
  { rank: 1, studentId: "s1", name: "Khánh Thy", tierKey: "ct", division: null, lp: 412, challenger: true, grandmaster: false, isViewer: false, frameKey: "ct", schoolName: null, className: "7A1", hidden: false },
  { rank: 2, studentId: "s2", name: "Gia Huy", tierKey: "kc", division: 1, lp: 80, challenger: false, grandmaster: false, isViewer: false, frameKey: null, schoolName: null, className: "7A2", hidden: false },
  { rank: 12, studentId: "me", name: "Nguyễn Minh Anh", tierKey: "bac", division: 3, lp: 47, challenger: false, grandmaster: false, isViewer: true, frameKey: "bac", schoolName: null, className: "7A1", hidden: false },
];

/** Gỗ, Sắt and Đồng unlocked; Bạch kim earned in an earlier course; the rest locked. */
export const MY_FRAMES: MyFrames = {
  selected: "dong",
  frames: TIER_KEYS.map((tierKey) => ({
    tierKey,
    unlocked: ["go", "sat", "dong", "bk"].includes(tierKey),
    unlockedAt: null,
    schoolYear: tierKey === "bk" ? "hè 2026" : "2026-2027",
  })),
};

export function renderWithQuery(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}
