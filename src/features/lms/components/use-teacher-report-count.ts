import { useEffect, useState } from "react";

import { useTeacherReports } from "@/features/elearning/chat/api/teacher-reports-query";

/** Open reports for the menu badge; `undefined` hides the item. Asked after the first paint, so it never delays the first screen. */
export function useTeacherReportCount(allowed: boolean) {
  const [painted, setPainted] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setPainted(true), 0);
    return () => window.clearTimeout(timer);
  }, []);
  return useTeacherReports(painted && allowed).data?.length;
}
