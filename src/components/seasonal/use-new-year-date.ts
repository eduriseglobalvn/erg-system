import { useSyncExternalStore } from "react";

import { newYearDate } from "@/domain/seasonal/new-year-date";
import { activeNewYearPhase } from "@/domain/seasonal/new-year-season";
import { subscribeSeasonClock } from "@/themes/use-noel-phase";

const shownDay = () => newYearDate(activeNewYearPhase() ?? "countdown", new Date()).getTime();

/** The day on the New Year calendar; moves on at midnight. */
export const useNewYearDate = () => new Date(useSyncExternalStore(subscribeSeasonClock, shownDay));
