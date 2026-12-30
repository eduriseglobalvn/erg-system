import { describe, expect, it } from "vitest";

import {
  activityDayRows,
  activityHourRows,
  activityKpis,
  applyActivityDelta,
  averageScore,
  percentTrend,
  sparkBars,
  vietnamHour,
  type HomeActivity,
  type HomeActivityDay,
} from "./home-activity-model";

const day = (date: string, patch: Partial<HomeActivityDay> = {}): HomeActivityDay => ({
  date, practice: 0, test: 0, scoreSum: 0, scoredCount: 0, activeStudents: 0, ...patch,
});

/** 14 days ending 2026-12-24; the given patches fill the days from the end backwards. */
function activity(...fromToday: Array<Partial<HomeActivityDay>>): HomeActivity {
  const days = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(Date.UTC(2026, 11, 11 + index)).toISOString().slice(0, 10);
    return day(date, fromToday[13 - index]);
  });
  return {
    today: "2026-12-24",
    days,
    hours: Array.from({ length: 24 }, (_, hour) => ({ hour, today: 0, average: 0 })),
    schools: [{ schoolId: "s1", submissions: [0, 0, 0, 0, 0, 0, 2] }],
  };
}

describe("applyActivityDelta", () => {
  const delta = { date: "2026-12-24", hour: 9, practice: 2, test: 1, activeStudents: 2, scoreSum: 150, scoredCount: 2, schools: { s1: 2, s2: 1 } };

  it("adds the delta to today, to its hour and to each school's last day", () => {
    const next = applyActivityDelta(activity({ practice: 5, test: 1, scoreSum: 400, scoredCount: 5, activeStudents: 4 }), delta);

    expect(next.days.at(-1)).toEqual(day("2026-12-24", { practice: 7, test: 2, scoreSum: 550, scoredCount: 7, activeStudents: 6 }));
    expect(next.days.at(-2)).toEqual(day("2026-12-23"));
    expect(next.hours[9].today).toBe(3);
    expect(next.hours[8].today).toBe(0);
    expect(next.schools).toEqual([
      { schoolId: "s1", submissions: [0, 0, 0, 0, 0, 0, 4] },
      { schoolId: "s2", submissions: [0, 0, 0, 0, 0, 0, 1] },
    ]);
  });

  it("leaves the data alone when the delta is for another day", () => {
    const data = activity({ practice: 5 });
    expect(applyActivityDelta(data, { ...delta, date: "2026-12-25" })).toBe(data);
  });
});

describe("activity numbers", () => {
  it("averages on the 10-point scale and has no average without scored hand-ins", () => {
    expect(averageScore([day("d", { scoreSum: 150, scoredCount: 2 }), day("d", { scoreSum: 90, scoredCount: 1 })])).toBe(8);
    expect(averageScore([day("d", { practice: 3 })])).toBeNull();
  });

  it("cuts the chart rows to the range and labels them dd/MM", () => {
    const rows = activityDayRows(activity({ practice: 3, test: 1, scoreSum: 70, scoredCount: 1 }).days, 7);
    expect(rows).toHaveLength(7);
    expect(rows.at(-1)).toEqual({ date: "2026-12-24", label: "24/12", practice: 3, test: 1, score: 7 });
    expect(rows[0].score).toBeNull();
  });

  it("starts at the first day with a hand-in, keeping at least a week", () => {
    const days = activity({ practice: 3 }, {}, {}, {}, {}, {}, {}, {}, { practice: 2 }).days;
    expect(activityDayRows(days, 30).map((row) => row.label)[0]).toBe("16/12");
    expect(activityDayRows(days, 30)).toHaveLength(9);
    expect(activityDayRows(activity({ practice: 3 }).days, 30)).toHaveLength(7);
  });

  it("skips the quiet night, not one with hand-ins", () => {
    const night = (today: number) => Array.from({ length: 24 }, (_, hour) => ({ hour, today: hour === 2 ? today : 0, average: hour < 6 ? 0.1 : 4 }));
    expect(activityHourRows(night(0), 9)[0].label).toBe("6h");
    expect(activityHourRows(night(1), 9)[0].label).toBe("2h");
  });

  it("leaves the hours still to come empty and keeps a real zero", () => {
    const hours = [{ hour: 0, today: 19, average: 1 }, { hour: 7, today: 0, average: 2 }, { hour: 8, today: 0, average: 3 }];
    expect(activityHourRows(hours, 7).map((row) => row.today)).toEqual([19, 0, null]);
    // Just past midnight, before the new day is read: yesterday's hours stay.
    expect(activityHourRows([{ hour: 20, today: 5, average: 1 }], 0)[0].today).toBe(5);
    expect(vietnamHour(new Date("2026-12-30T00:25:00Z"))).toBe(7);
    expect(vietnamHour(new Date("2026-12-29T17:05:00Z"))).toBe(0);
  });

  it("compares today with last week up to the same time, not with the whole day", () => {
    const today = { practice: 6, test: 0, activeStudents: 5, scoreSum: 480, scoredCount: 6 };
    const lastWeek = { practice: 400, test: 0, activeStudents: 300, scoreSum: 28000, scoredCount: 400 };
    const [active, submissions, score] = activityKpis({ ...activity(today, {}, {}, {}, {}, {}, {}, lastWeek), lastWeekSoFar: { submissions: 4, activeStudents: 10 } });

    expect(active).toMatchObject({ value: "5", trend: { direction: "down", text: "-50%" } });
    expect(submissions).toMatchObject({ value: "6", trend: { direction: "up", text: "+50%" } });
    expect(submissions.spark).toEqual([0, 0, 0, 0, 0, 0, 6]);
    expect(score).toMatchObject({ value: "8,0", trend: { direction: "up", text: "+1,0" } });
    expect(score.spark).toBeUndefined();
  });

  it("shows no trend without a figure for last week, and no score before the first graded hand-in", () => {
    const [active, , score] = activityKpis(activity({ practice: 2, activeStudents: 2 }));
    expect(active.trend).toBeNull();
    expect(score.value).toBeNull();
    expect(percentTrend(3, 3)).toEqual({ direction: "flat", text: "0%" });
  });
});

describe("sparkBars", () => {
  it("draws a column per day from the baseline and none for a day without hand-ins", () => {
    expect(sparkBars([0, 10], 100, 20)).toEqual([{ height: 0, width: 35, x: 7.5, y: 20 }, { height: 20, width: 35, x: 57.5, y: 0 }]);
    // One hand-in beside a thousand is still seen.
    expect(sparkBars([1, 1000], 100, 20)[0].height).toBe(1.5);
  });
});
