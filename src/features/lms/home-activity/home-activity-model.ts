/** One Vietnam calendar day of hand-ins. `scoreSum` is a sum of percents (0-100) over the `scoredCount` hand-ins with a final score. */
export type HomeActivityDay = {
  date: string;
  practice: number;
  test: number;
  scoreSum: number;
  scoredCount: number;
  /** Students with at least one hand-in; null for days the backend no longer keeps (older than 14 days). */
  activeStudents: number | null;
};
export type HomeActivityHour = { hour: number; today: number; average: number };
/** Hand-ins of the last 7 days, oldest first, today last. */
export type HomeActivitySchool = { schoolId: string; submissions: number[] };
/** `GET /api/v1/lms/home/activity`: every series is continuous, `days` is oldest first and ends today. */
export type HomeActivity = {
  today: string;
  days: HomeActivityDay[];
  hours: HomeActivityHour[];
  schools: HomeActivitySchool[];
  /** The same weekday last week up to the current time of day; missing from a backend older than this page. */
  lastWeekSoFar?: { submissions: number; activeStudents: number };
};
/** Frame `delta` of topic `activity:home`: what the last few seconds add to today and to one hour. */
export type HomeActivityDelta = {
  date: string;
  hour: number;
  practice: number;
  test: number;
  activeStudents: number;
  scoreSum: number;
  scoredCount: number;
  schools: Record<string, number>;
};

export const ACTIVITY_RANGES = [7, 30, 90] as const;
export type ActivityRange = (typeof ACTIVITY_RANGES)[number];

/** Adds a realtime delta to today's point; a delta of another day leaves the data alone (the caller reads again). */
export function applyActivityDelta(data: HomeActivity, delta: HomeActivityDelta): HomeActivity {
  if (delta.date !== data.today || data.days.length === 0) return data;
  const last = data.days.length - 1;
  const days = data.days.map((day, index) => index !== last ? day : {
    ...day,
    practice: day.practice + delta.practice,
    test: day.test + delta.test,
    scoreSum: day.scoreSum + delta.scoreSum,
    scoredCount: day.scoredCount + delta.scoredCount,
    activeStudents: (day.activeStudents ?? 0) + delta.activeStudents,
  });
  const hours = data.hours.map((hour) => hour.hour === delta.hour ? { ...hour, today: hour.today + delta.practice + delta.test } : hour);
  const known = new Set(data.schools.map((school) => school.schoolId));
  const schools = [
    ...data.schools.map((school) => {
      const added = delta.schools[school.schoolId];
      return added ? { ...school, submissions: school.submissions.map((count, index, all) => index === all.length - 1 ? count + added : count) } : school;
    }),
    // A school with its first hand-in of the week has no row yet.
    ...Object.entries(delta.schools).filter(([id]) => !known.has(id)).map(([schoolId, added]) => ({ schoolId, submissions: [0, 0, 0, 0, 0, 0, added] })),
  ];
  return { ...data, days, hours, schools };
}

/** "2026-12-24" -> "24/12". */
export const dayLabel = (date: string) => `${date.slice(8, 10)}/${date.slice(5, 7)}`;

/** Average on the 10-point scale, or null when no hand-in has a final score. */
export function averageScore(days: readonly HomeActivityDay[]): number | null {
  const scored = days.reduce((sum, day) => sum + day.scoredCount, 0);
  if (scored === 0) return null;
  return Math.round(days.reduce((sum, day) => sum + day.scoreSum, 0) / scored) / 10;
}

export type ActivityDayRow = { date: string; label: string; practice: number; test: number; score: number | null };

/** The last `range` days as chart rows. */
export function activityDayRows(days: readonly HomeActivityDay[], range: number): ActivityDayRow[] {
  return days.slice(-range).map((day) => ({ date: day.date, label: dayLabel(day.date), practice: day.practice, test: day.test, score: averageScore([day]) }));
}

export type ActivityHourRow = { label: string; today: number | null; average: number };

/** The current hour in Vietnam, whatever the device's time zone. */
export const vietnamHour = (now = new Date()) => Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Ho_Chi_Minh" }).format(now));

/** Chart rows of the day by hour; an hour still to come has no value, which is not the same as zero hand-ins. */
export function activityHourRows(hours: readonly HomeActivityHour[], currentHour: number): ActivityHourRow[] {
  return hours.map(({ hour, today, average }) => ({ label: `${hour}h`, today: hour > currentHour && today === 0 ? null : today, average }));
}

export type ActivityTrend = { direction: "up" | "down" | "flat"; text: string };

/** Change against the earlier value as a percent; null when there is nothing to compare with. */
export function percentTrend(current: number, previous: number | null): ActivityTrend | null {
  if (previous === null || previous === 0) return null;
  const percent = Math.round(((current - previous) / previous) * 100);
  return { direction: percent > 0 ? "up" : percent < 0 ? "down" : "flat", text: `${percent > 0 ? "+" : ""}${percent}%` };
}

const scoreText = (value: number) => value.toLocaleString("vi-VN", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

export type ActivityKpi = {
  id: "active" | "submissions" | "score";
  label: string;
  /** Formatted; null when there is no data yet (shown as a dash). */
  value: string | null;
  trend: ActivityTrend | null;
  /** What the trend compares with. */
  trendLabel: string;
  /** Last 7 days, oldest first. */
  spark: number[];
};

/** The three activity numbers of the home page: today so far against last week up to the same time, the score against the 7 days before. */
export function activityKpis(data: HomeActivity): ActivityKpi[] {
  const week = data.days.slice(-7);
  const before = data.days.slice(-14, -7);
  const today = week[week.length - 1];
  const lastWeek = data.lastWeekSoFar;
  const total = (day: HomeActivityDay | undefined) => (day ? day.practice + day.test : 0);
  const score = averageScore(week);
  const scoreBefore = averageScore(before);
  const scoreDiff = score === null || scoreBefore === null ? null : Math.round((score - scoreBefore) * 10) / 10;
  return [
    {
      id: "active",
      label: "Học sinh hoạt động hôm nay",
      value: today ? String(today.activeStudents ?? 0) : null,
      trend: percentTrend(today?.activeStudents ?? 0, lastWeek?.activeStudents ?? null),
      trendLabel: "so với cùng giờ tuần trước",
      spark: week.map((day) => day.activeStudents ?? 0),
    },
    {
      id: "submissions",
      label: "Bài nộp hôm nay",
      value: today ? String(total(today)) : null,
      trend: percentTrend(total(today), lastWeek?.submissions ?? null),
      trendLabel: "so với cùng giờ tuần trước",
      spark: week.map(total),
    },
    {
      id: "score",
      label: "Điểm TB 7 ngày",
      value: score === null ? null : scoreText(score),
      trend: scoreDiff === null ? null : { direction: scoreDiff > 0 ? "up" : scoreDiff < 0 ? "down" : "flat", text: `${scoreDiff > 0 ? "+" : ""}${scoreText(scoreDiff)}` },
      trendLabel: "so với 7 ngày trước",
      // A day without scores keeps the last known average so the line does not dive to zero.
      spark: week.reduce<number[]>((points, day) => [...points, averageScore([day]) ?? points[points.length - 1] ?? score ?? 0], []),
    },
  ];
}

/** True when the shown range has at least one hand-in. */
export const hasSubmissions = (rows: readonly ActivityDayRow[]) => rows.some((row) => row.practice + row.test > 0);

/** SVG path data of a sparkline inside a `width` x `height` box: the line, and the same line closed down to the baseline. */
export function sparklinePaths(values: readonly number[], width: number, height: number): { line: string; area: string } | null {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const step = width / (values.length - 1);
  const points = values.map((value, index) => {
    // 1px inset keeps the stroke inside the box at both extremes.
    const y = height - 1 - ((value - min) / (max - min)) * (height - 2);
    return `${(index * step).toFixed(1)},${y.toFixed(1)}`;
  });
  const line = `M${points.join("L")}`;
  return { line, area: `${line}L${width},${height}L0,${height}Z` };
}
