import { useNewYearDate } from "@/components/seasonal/use-new-year-date";
import { useNoelTime } from "@/components/seasonal/use-noel-time";
import { newYearDaysLeft, newYearTarget } from "@/domain/seasonal/new-year-date";
import type { NewYearPhase } from "@/domain/seasonal/new-year-season";

import type { SeasonMoment } from "../types";

/** What the calendar says for a part that is on screen; moves at midnight and at 06:00 / 18:00. */
export function useSeasonMoment(phase: NewYearPhase, phone: boolean): SeasonMoment {
  const time = useNoelTime();
  const date = useNewYearDate();
  const year = newYearTarget(date);
  const daysLeft = newYearDaysLeft(date);
  const greeting = phase === "day" ? `Chúc mừng năm mới ${year}` : `Còn ${daysLeft} ngày nữa là đến năm ${year}`;
  return { phase, time, phone, date, year, daysLeft, greeting };
}
