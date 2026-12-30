// Which scenery stands around the board today: the photo board-<season>.webp. No drawing here.
import { LUNAR_NEW_YEAR } from "@/domain/seasonal/lunar-new-year";
import { noelPhase } from "@/domain/seasonal/noel-season";

export type TownSeason = "garden" | "noel" | "tet";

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
  const near = LUNAR_NEW_YEAR.some((first) => {
    const days = (date.getTime() - first.getTime()) / DAY_MS;
    return days >= -TET_BEFORE && days < TET_AFTER + 1;
  });
  return near ? "tet" : "garden";
}

export const boardPhoto = (season: TownSeason) => `${import.meta.env.BASE_URL}games/town/board-${season}.webp`;
