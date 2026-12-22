import { useSyncExternalStore } from "react";

import { activeNoelTime } from "@/domain/seasonal/noel-season";
import { useNoelLook } from "@/themes/student-theme-store";

// Re-checked every minute and when the tab comes back.
function subscribe(check: () => void) {
  const id = setInterval(check, 60_000);
  document.addEventListener("visibilitychange", check);
  return () => {
    clearInterval(id);
    document.removeEventListener("visibilitychange", check);
  };
}

/** Day or evening art: the student's pick inside their portal, the clock everywhere else. */
export function useNoelTime() {
  const look = useNoelLook();
  return useSyncExternalStore(subscribe, () => activeNoelTime(look));
}
