import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { loadPart } from "@/components/seasonal/new-year/pack";

import { givenName } from "@/domain/formatters/format-initials";
import { activeSeason } from "@/domain/seasonal/new-year-season";
import type { QuizSeason } from "@/domain/seasonal/quiz-season";
import { studentDashboardQueryKeys } from "@/features/elearning/student-dashboard/api/student-dashboard-query";
import type { StudentDashboardAssignment, StudentDashboardProfile } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { isNoelQuizDecorated, noelQuizStation } from "@/features/elearning/student-dashboard/utils/noel-quiz-season";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { getCurrentElearningViewerSession } from "@/platform/auth/api/elearning-viewer-session";

type Cached = { assignments?: StudentDashboardAssignment[]; assignmentsHasMore?: boolean; profile?: StudentDashboardProfile };

/** Read once as the player opens, from what the dashboard already loaded: no request, and a later refetch cannot move the train twice. */
export function useNoelQuizSeason(assignment: { id?: string; kind?: StudentDashboardAssignment["kind"] }, preview: boolean): QuizSeason | undefined {
  const queryClient = useQueryClient();
  const [season] = useState<QuizSeason | undefined>(() => {
    const viewer = getCurrentElearningViewerSession();
    const active = activeSeason();
    if (!isNoelQuizDecorated({ phase: active, viewer, preview, assignment })) return undefined;
    // The longest cached list ("Xem thêm" keeps its own entry next to the first page).
    const cached = queryClient
      .getQueriesData<Cached>({ queryKey: studentDashboardQueryKeys.workspace({ accountId: viewer?.id, tenantId: getDefaultTenantId() }) })
      .map(([, data]) => data)
      .sort((a, b) => (b?.assignments?.length ?? 0) - (a?.assignments?.length ?? 0))[0];
    // Fetched as the player opens, so the welcome drawing is there with the screen.
    if (active === "new-year") void loadPart("quiz");
    const name = givenName(cached?.profile?.name || viewer?.name);
    const station = noelQuizStation(cached?.assignments ?? [], assignment.id, cached?.assignmentsHasMore);
    return active === "new-year" ? { theme: "new-year", name, station } : { name, station };
  });
  return season;
}
