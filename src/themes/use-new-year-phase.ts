import { useSyncExternalStore } from "react";

import { activeNewYearPhase, activeStaffPhase } from "@/domain/seasonal/new-year-season";
import { subscribeSeasonClock } from "./use-noel-phase";

/** The New Year phase for rendering: a page left open moves on, and starts or drops the season, by itself. */
export const useNewYearPhase = () => useSyncExternalStore(subscribeSeasonClock, activeNewYearPhase);
/** The same for admin, teacher and sign-in pages, which also dress for Tết Nguyên Đán. */
export const useStaffNewYearPhase = () => useSyncExternalStore(subscribeSeasonClock, activeStaffPhase);
