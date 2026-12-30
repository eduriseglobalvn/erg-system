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

/** Fewest days a chart keeps: with less, a new school's first hand-ins would be one lone column. */
const MIN_DAYS = 7;

/** The last `range` days as chart rows, from the first day with a hand-in: the days before it would only be an empty stretch. */
export function activityDayRows(days: readonly HomeActivityDay[], range: number): ActivityDayRow[] {
  const window = days.slice(-range);
  const first = window.findIndex((day) => day.practice + day.test > 0);
  return window.slice(Math.min(Math.max(0, first), Math.max(0, window.length - MIN_DAYS))).map((day) => ({ date: day.date, label: dayLabel(day.date), practice: day.practice, test: day.test, score: averageScore([day]) }));
}

export type ActivityHourRow = { label: string; today: number | null; average: number };

/** The current hour in Vietnam, whatever the device's time zone. */
export const vietnamHour = (now = new Date()) => Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Ho_Chi_Minh" }).format(now));

/** The hours before this one are drawn only when they have hand-ins. */
const DAY_START = 6;

/** Chart rows of the day by hour, without the quiet night before it; an hour still to come has no value, which is not the same as zero hand-ins. */
export function activityHourRows(hours: readonly HomeActivityHour[], currentHour: number): ActivityHourRow[] {
  const busy = hours.findIndex(({ hour, today, average }) => hour >= DAY_START || today > 0 || average >= 0.5);
  return hours.slice(Math.max(0, busy)).map(({ hour, today, average }) => ({ label: `${hour}h`, today: hour > currentHour && today === 0 ? null : today, average }));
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
  /** Counts of the last 7 days, oldest first; the score has none, its columns would all look alike. */
  spark?: number[];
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
      value: today ? (today.activeStudents ?? 0).toLocaleString("vi-VN") : null,
      trend: percentTrend(today?.activeStudents ?? 0, lastWeek?.activeStudents ?? null),
      trendLabel: "so với cùng giờ tuần trước",
      spark: week.map((day) => day.activeStudents ?? 0),
    },
    {
      id: "submissions",
      label: "Bài nộp hôm nay",
      value: today ? total(today).toLocaleString("vi-VN") : null,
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
    },
  ];
}

/** True when the shown range has at least one hand-in. */
export const hasSubmissions = (rows: readonly ActivityDayRow[]) => rows.some((row) => row.practice + row.test > 0);

export type SparkBar = { height: number; width: number; x: number; y: number };

/** Columns of a small chart inside a `width` x `height` box, all from the baseline; a day above zero is always visible. */
export function sparkBars(values: readonly number[], width: number, height: number): SparkBar[] {
  const max = Math.max(...values, 1);
  const step = width / values.length;
  return values.map((value, index) => {
    const tall = value > 0 ? Math.max(1.5, (value / max) * height) : 0;
    return { height: tall, width: step * 0.7, x: index * step + step * 0.15, y: height - tall };
  });
}
