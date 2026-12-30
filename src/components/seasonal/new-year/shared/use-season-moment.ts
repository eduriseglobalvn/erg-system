import { useNewYearDate } from "@/components/seasonal/use-new-year-date";
import { useNoelTime } from "@/components/seasonal/use-noel-time";
import { newYearDaysLeft, newYearTarget } from "@/domain/seasonal/new-year-date";
import { lunarOffset } from "@/domain/seasonal/lunar-new-year";
import { canChi, newYearLine } from "@/domain/seasonal/new-year-lines";
import type { NewYearPhase } from "@/domain/seasonal/new-year-season";

import type { SeasonMoment } from "../types";

/** What the calendar says for a part that is on screen; moves at midnight and at 06:00 / 18:00. */
export function useSeasonMoment(phase: NewYearPhase, phone: boolean): SeasonMoment {
  const time = useNoelTime();
  const date = useNewYearDate();
  const line = newYearLine(date);
  const offset = lunarOffset(date);
  const lunar = offset !== null;
  const year = lunar ? date.getFullYear() : newYearTarget(date);
  const daysLeft = lunar ? -offset : newYearDaysLeft(date);
  const name = lunar ? `Tết ${canChi(year)}` : `năm ${year}`;
  const greeting = phase === "day" ? `Chúc mừng ${lunar ? name : `năm mới ${year}`}` : `Còn ${daysLeft} ngày nữa là đến ${name}`;
  return { phase, time, phone, date, year, daysLeft, greeting, line, lunar };
}
