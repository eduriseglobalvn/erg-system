import { useCallback, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { studentDashboardQueryKeys } from "@/features/elearning/student-dashboard/api/student-dashboard-query";
import { studentPetKeys } from "@/features/elearning/student-pet/api/student-pet-api";
import { studentRankKeys } from "@/features/elearning/student-tier/api/student-tier-api";
import { useRealtimeTopic } from "@/lib/realtime/use-realtime-topic";

const REFRESH_MIN_MS = 500;
const REFRESH_SPREAD_MS = 7_500;

/**
 * A push to the student (new assignment, announcement…) reloads the dashboard instead of waiting for focus or staleTime.
 * The open tab also listens on `student:<login id>`, which the backend nudges when an assignment reaches this learner (BUG-015).
 */
export function useStudentPushRefresh(accountId?: string | null) {
  const queryClient = useQueryClient();

  const timer = useRef<number | undefined>(undefined);

  // One assignment nudges every pupil of a class or grade in the same second, and a pupil can get both the topic nudge
  // and the push: each device waits its own random moment and joins what arrives meanwhile (erg-system#644).
  const refresh = useCallback(() => {
    if (timer.current !== undefined) return;
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      // A hidden tab only marks the reads old; they load when the pupil comes back.
      const refetchType = document.visibilityState === "hidden" ? "none" : "active";
      void queryClient.invalidateQueries({ queryKey: studentDashboardQueryKeys.root, refetchType });
      // A regrade or a missed-assignment sweep may also move XP: old now, read at the next screen or focus, not by everyone at once.
      void queryClient.invalidateQueries({ queryKey: studentRankKeys.root, refetchType: "none" });
      void queryClient.invalidateQueries({ queryKey: studentPetKeys.root, refetchType: "none" });
    }, REFRESH_MIN_MS + Math.random() * REFRESH_SPREAD_MS);
  }, [queryClient]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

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
