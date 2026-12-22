import { useEffect, useState } from "react";

import { activeNoelTime } from "@/domain/seasonal/noel-season";

/** Day or evening art, re-checked every minute and when the tab comes back. */
export function useNoelTime() {
  const [time, setTime] = useState(activeNoelTime);
  useEffect(() => {
    const check = () => setTime(activeNoelTime());
    const id = setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return time;
}
