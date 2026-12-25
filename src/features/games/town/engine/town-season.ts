// Which scenery stands around the board today, and its colours. No drawing here.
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

export type TownLook = {
  /** Behind the 3D picture, where the lawn ends. */
  sky: string;
  lawn: string;
  patch: string;
  paving: string;
  pond: string;
  shore: string;
  /** Grass of the school yard on the board, top and bottom. */
  yard: readonly [string, string];
  trunk: string;
  /** Lower and upper part of a tree. */
  leaves: readonly [string, string];
  /** Round crowns (blossom trees) instead of pines. */
  round: boolean;
  bush: string;
  rock: string;
  /** Small dots on the ground: flowers, baubles, fallen petals. */
  dots: readonly string[];
  /** Roof colour of every house; absent means a darker tone of its walls. */
  roof?: string;
};

export const LOOKS: Record<TownSeason, TownLook> = {
  garden: {
    sky: "#7cc56c", lawn: "#7cc56c", patch: "#6ab85c", paving: "#e9d9b0", pond: "#5cb8e6", shore: "#d8c78f", yard: ["#9bd98c", "#6fbf73"],
    trunk: "#7a5637", leaves: ["#3f9b57", "#57b56a"], round: false, bush: "#4ea85a", rock: "#b9bcc4",
    dots: ["#ffffff", "#ffd95a", "#ff8fb1", "#ff6b5e", "#c9a0ff"],
  },
  noel: {
    sky: "#dde8f2", lawn: "#dde8f2", patch: "#c9d9e8", paving: "#c7b79a", pond: "#a9d8ee", shore: "#f4f8fb", yard: ["#d3e2ee", "#b4cbdc"],
    trunk: "#6b4a30", leaves: ["#2f7d54", "#f4f8fb"], round: false, bush: "#eef4f9", rock: "#aab4c2",
    dots: ["#e2504c", "#f2b632", "#2fa866", "#2f7de1", "#ffffff"], roof: "#f4f8fb",
  },
  tet: {
    sky: "#a8d58a", lawn: "#a8d58a", patch: "#97c979", paving: "#f0dcae", pond: "#6fc3e0", shore: "#e0cf96", yard: ["#b9e3a0", "#8fcf7c"],
    trunk: "#5e4030", leaves: ["#f58fb0", "#ffd24a"], round: true, bush: "#5fae5a", rock: "#c2bdb4",
    dots: ["#f58fb0", "#ffd24a", "#e2504c", "#ffffff"], roof: "#c8433a",
  },
};
