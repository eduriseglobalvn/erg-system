/* The sign-in hand-over of whichever season is on. Lazy: the store in the shell only mounts what this fetches. */
import { createElement, type ComponentType } from "react";

import { newYearTarget } from "@/domain/seasonal/new-year-date";
import { activeSeason, softImport } from "@/domain/seasonal/new-year-season";
import { activeNoelTime } from "@/domain/seasonal/noel-season";

export async function fetchSeasonHandover(): Promise<ComponentType | null> {
  if (activeSeason() === "noel") return (await import("./noel-handover")).default;
  const { loadPart, peekPart } = await softImport(() => import("./new-year/pack"));
  await loadPart("leave");
  const Leave = peekPart("leave");
  return Leave ? () => createElement(Leave, { time: activeNoelTime(), year: newYearTarget(new Date()) }) : null;
}
