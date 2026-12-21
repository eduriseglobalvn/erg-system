import { describe, expect, it } from "vitest";

import type { ClassRankStudent } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { classRankRows, tierDistribution } from "@/features/elearning/class-leaderboard/class-rank-model";

const student = (over: Partial<ClassRankStudent>): ClassRankStudent => ({
  studentId: "s", name: "A", tierKey: "bac", division: 2, lp: 50, challenger: false, gradeRank: 1, gradeSize: 10,
  weekXp: 0, weekReasons: [], weekMove: null, inSeries: false, seriesWins: 0, seriesLosses: 0, ...over,
});

describe("classRankRows", () => {
  it("orders by tier, division and XP, and reads the week's ledger", () => {
    const rows = classRankRows([
      student({ studentId: "low", tierKey: "bac", division: 3, lp: 90, weekReasons: [{ reason: "LATE", count: 2, delta: -40 }] }),
      student({ studentId: "none", tierKey: null, division: null, lp: 0 }),
      student({ studentId: "td", tierKey: "ct", division: null, challenger: true, weekReasons: [{ reason: "ON_TIME", count: 1, delta: 10 }] }),
      student({ studentId: "ct", tierKey: "ct", division: null, lp: 900 }),
    ], new Map([["td", 5]]));
    expect(rows.map((row) => row.studentId)).toEqual(["td", "ct", "low", "none"]);
    expect(rows[0]).toMatchObject({ emblem: "td", rankName: "Thách đấu", streakDays: 5, submitted: true, place: 1 });
    expect(rows[2]).toMatchObject({ submitted: true, penalties: ["Nộp trễ −40 (2 lần)"] });
    expect(rows[3]).toMatchObject({ rankName: "Chưa xếp bậc", submitted: false });
    expect(tierDistribution(rows)).toEqual([{ emblem: "td", count: 1 }, { emblem: "ct", count: 1 }, { emblem: "bac", count: 1 }, { emblem: null, count: 1 }]);
  });
});
