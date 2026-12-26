import { loadPart, usePart } from "@/components/seasonal/new-year/pack";
import { useNoelTime } from "@/components/seasonal/use-noel-time";
import { useActiveErgScheme } from "@/themes/student-theme-store";

// The sidebar is on screen before any effect runs: ask for its chrome at once so it does not flash the default look.
void loadPart("chrome");

/** The New Year sidebar's colours and art, or null when it keeps its own (off season, another scheme, chunk not here). */
export function useNewYearSidebar() {
  const time = useNoelTime();
  const scheme = useActiveErgScheme();
  const chrome = usePart("chrome");
  return chrome && scheme === "new-year" ? { time, ...chrome.student(time) } : null;
}
