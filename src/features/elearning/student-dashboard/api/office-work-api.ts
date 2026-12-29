import { useQuery } from "@tanstack/react-query";

import type { OfficeApp } from "@/features/lms/office-exams/office-exam-types";
import { apiRequest, hasApiBase } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import { getAuthScope } from "@/platform/auth/api/auth-storage";

/** A practical Office exam given to this student. It is done in the ERG Exam app, not in the browser. */
export type OfficeWork = {
  id: string; title: string; app: OfficeApp; kind: "training" | "testing"; teacherName: string | null;
  openAt: string | null; dueAt: string | null; closed: boolean; taskCount: number; passScore: number;
  attemptCount: number; bestScore: number | null; latestScore: number | null; retakeGranted: boolean;
  /** null: the exam's files were never put on the LMS, so the app has nothing to open. */
  packageVersion: string | null;
};

type Portal = "elearning" | "lms";

/** Read again whenever the student comes back to the page: that is how a score sent by the app shows up. */
export const useOfficeWorkQuery = (portal: Portal) =>
  useQuery({
    enabled: hasApiBase(),
    queryFn: ({ signal }) => apiRequest<OfficeWork[]>(API_ENDPOINTS.lms.practiceMine, { portal, signal }),
    queryKey: ["elearning", "office-work", getAuthScope(portal)],
    refetchOnWindowFocus: "always",
  });

/** Opens the assignment in ERG Exam, signed in as this student through a code that works once, for a minute. */
export async function openInErgExam(assignmentId: string, portal: Portal) {
  const { code } = await apiRequest<{ code: string }>(API_ENDPOINTS.auth.appCode, { method: "POST", portal });
  window.location.assign(`ergexam://assignment/${assignmentId}?code=${code}`);
}
