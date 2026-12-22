import { useSyncExternalStore } from "react";

import { activeNoelTime } from "@/domain/seasonal/noel-season";
import { useNoelLook } from "@/themes/student-theme-store";
import { subscribeNoelClock } from "@/themes/use-noel-phase";

/** Day or evening art: the student's pick inside their portal, the clock everywhere else. */
export function useNoelTime() {
  const look = useNoelLook();
  return useSyncExternalStore(subscribeNoelClock, () => activeNoelTime(look));
}
