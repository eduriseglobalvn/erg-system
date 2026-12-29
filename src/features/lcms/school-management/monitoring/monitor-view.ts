import { type MonitorUnit, type MonitorWeek, type TrainingMonitor } from "@/features/lcms/school-management/monitoring/training-monitor-api";
import { dayMonth, lastWeek, shortSchoolName, totalWeeks } from "@/features/lcms/school-management/monitoring/monitor-model";

/** One line or column of a comparison: a school, or a class once a school is chosen. */
export type MonitorRow = { fullName: string; id: string; name: string; onOpen: () => void; unit: MonitorUnit; week: MonitorWeek };

/** Everything the four tabs read, already cut to the weeks on screen. */
export type MonitorView = {
  /** Every school in reach, for ranking and for the average a chosen school is held against. */
  allSchools: ReadonlyArray<MonitorUnit>;
  monitor: TrainingMonitor;
  openScores: (schoolId: string, classId: string) => void;
  previous: MonitorWeek;
  /** First day of the figures that cover the whole window: who left, who joined. */
  since: string;
  rows: MonitorRow[];
  /** The chosen school; null while all schools are shown. */
  school: MonitorUnit | null;
  selectSchool: (schoolId: string) => void;
  /** Classes and schools of a comparison are called by this word. */
  unitWord: "lớp" | "trường";
  week: MonitorWeek;
  weekCount: number;
  weekLabels: string[];
  weeks: MonitorWeek[];
  allWeeks: MonitorWeek[];
};

export function buildMonitorView({ all, monitor, openScores, schoolId, selectSchool, weekCount }: {
  all: TrainingMonitor;
  monitor: TrainingMonitor;
  openScores: MonitorView["openScores"];
  schoolId: string | null;
  selectSchool: MonitorView["selectSchool"];
  weekCount: number;
}): MonitorView {
  const school = schoolId ? all.units.find((unit) => unit.id === schoolId) ?? null : null;
  const total = totalWeeks(monitor.units, monitor.weeks.length);
  return {
    allSchools: all.units,
    allWeeks: totalWeeks(all.units, all.weeks.length).slice(-weekCount),
    monitor,
    openScores,
    previous: total[total.length - 2],
    rows: monitor.units.map((unit) => ({
      fullName: school ? `Lớp ${unit.name}` : unit.name,
      id: unit.id,
      name: school ? unit.name : shortSchoolName(unit.name),
      onOpen: () => (school ? openScores(school.id, unit.id) : selectSchool(unit.id)),
      unit,
      week: lastWeek(unit),
    })),
    school,
    selectSchool,
    since: dayMonth(monitor.weeks[0].start),
    unitWord: school ? "lớp" : "trường",
    week: total[total.length - 1],
    weekCount,
    weekLabels: monitor.weeks.slice(-weekCount).map((week) => dayMonth(week.start)),
    weeks: total.slice(-weekCount),
  };
}

/** Highest first by `value`; rows without a figure are left out. */
export function rankRows(rows: ReadonlyArray<MonitorRow>, value: (row: MonitorRow) => number | null, lowestFirst = false): Array<MonitorRow & { value: number }> {
  return rows
    .flatMap((row) => {
      const figure = value(row);
      return figure === null ? [] : [{ ...row, value: figure }];
    })
    .sort((a, b) => (lowestFirst ? a.value - b.value : b.value - a.value) || a.name.localeCompare(b.name, "vi", { numeric: true }));
}

/** Longest list a bar card shows before it names how many it left out. */
export const TOP_ROWS = 12;
export const cutNote = (shown: number, total: number, word: string) => (total > shown ? `Hiện ${shown} / ${total} ${word}` : null);
