import { useCallback, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { studentDashboardQueryKeys } from "@/features/elearning/student-dashboard/api/student-dashboard-query";
import { studentPetKeys } from "@/features/elearning/student-pet/api/student-pet-api";
import { studentRankKeys } from "@/features/elearning/student-tier/api/student-tier-api";
import { useRealtimeTopic } from "@/lib/realtime/use-realtime-topic";

/**
 * A push to the student (new assignment, announcement…) reloads the dashboard instead of waiting for focus or staleTime.
 * The open tab also listens on `student:<login id>`, which the backend nudges when an assignment reaches this learner (BUG-015).
 */
export function useStudentPushRefresh(accountId?: string | null) {
  const queryClient = useQueryClient();

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: studentDashboardQueryKeys.root });
    // A regrade or a missed-assignment sweep also moves XP.
    void queryClient.invalidateQueries({ queryKey: studentRankKeys.root });
    void queryClient.invalidateQueries({ queryKey: studentPetKeys.root });
  }, [queryClient]);

  useRealtimeTopic(accountId ? `student:${accountId}` : null, refresh);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    // public/pwa-push.js posts every push it shows to the open tabs.
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type !== "erg:notification-push") return;
      const portal = event.data.payload?.portal;
      if (typeof portal !== "string" || portal.toLowerCase() !== "elearning") return;
      refresh();
    };

    navigator.serviceWorker.addEventListener("message", handleMessage);
    return () => navigator.serviceWorker.removeEventListener("message", handleMessage);
  }, [refresh]);
}
