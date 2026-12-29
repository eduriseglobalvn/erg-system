// Which scenery stands around the board today: the photo board-<season>.webp. No drawing here.
import { noelPhase } from "@/domain/seasonal/noel-season";

export type TownSeason = "garden" | "noel" | "tet";

/** First day of the lunar new year. shortcut: a list up to 2032, add years (or a lunar calendar) before it runs out. */
const TET = ["2027-02-06", "2028-01-26", "2029-02-13", "2030-02-03", "2031-01-23", "2032-02-11"];
const DAY_MS = 86_400_000;
/** Decorated from two weeks before the first day to a week after it. */
const TET_BEFORE = 14;
const TET_AFTER = 7;

/**
 * Christmas on the days the rest of the LMS is decorated for it, Tết around the lunar new year, a green garden otherwise.
 * `?scene=noel|tet|garden` in the address forces one, for testing.
 */
export function townSeason(date: Date, forced?: string | null): TownSeason {
  if (forced === "noel" || forced === "tet" || forced === "garden") return forced;
  if (noelPhase(date)) return "noel";
  const near = TET.some((day) => {
    const [year, month, first] = day.split("-").map(Number);
    const days = (date.getTime() - new Date(year, month - 1, first).getTime()) / DAY_MS;
    return days >= -TET_BEFORE && days < TET_AFTER + 1;
  });
  return near ? "tet" : "garden";
}

export const boardPhoto = (season: TownSeason) => `${import.meta.env.BASE_URL}games/town/board-${season}.webp`;
