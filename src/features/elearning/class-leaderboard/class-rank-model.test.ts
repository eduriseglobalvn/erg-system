import { describe, expect, it } from "vitest";

import type { ClassRankStudent } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { classRankRows, tierDistribution } from "@/features/elearning/class-leaderboard/class-rank-model";

const student = (over: Partial<ClassRankStudent>): ClassRankStudent => ({
  studentId: "s", name: "A", tierKey: "bac", division: 2, lp: 50, challenger: false, grandmaster: false, gradeRank: 1, gradeSize: 10,
  weekXp: 0, weekReasons: [], weekMove: null, inSeries: false, seriesWins: 0, seriesLosses: 0, seriesGames: 3, ...over,
});

describe("classRankRows", () => {
  it("puts Đại cao thủ between Thách đấu and Cao thủ, and Lục bảo between Bạch kim and Kim cương", () => {
    const rows = classRankRows([
      student({ studentId: "bk", tierKey: "bk", division: 1 }),
      student({ studentId: "ct", tierKey: "ct", division: null, lp: 900 }),
      student({ studentId: "kc", tierKey: "kc", division: 4 }),
      student({ studentId: "dct", tierKey: "ct", division: null, grandmaster: true }),
      student({ studentId: "lb", tierKey: "lb", division: 4 }),
      student({ studentId: "td", tierKey: "ct", division: null, challenger: true }),
    ], new Map());
    expect(rows.map((row) => row.studentId)).toEqual(["td", "dct", "ct", "kc", "lb", "bk"]);
    expect(rows[1]).toMatchObject({ emblem: "dct", rankName: "Đại cao thủ" });
    expect(tierDistribution(rows).map((part) => part.emblem)).toEqual(["td", "dct", "ct", "kc", "lb", "bk"]);
  });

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

  it("leaves out rushed penalties a rule change paid back, and counts only the rest", () => {
    const penalties = (rushed: [number, number], refund: [number, number]) => classRankRows([student({
      weekReasons: [{ reason: "RUSHED", count: rushed[0], delta: rushed[1] }, { reason: "RUSHED_REFUND", count: refund[0], delta: refund[1] }],
    })], new Map())[0].penalties;
    expect(penalties([4, -80], [4, 80])).toEqual([]);
    expect(penalties([5, -100], [4, 100])).toEqual(["Nộp vội −20"]);
  });
});
