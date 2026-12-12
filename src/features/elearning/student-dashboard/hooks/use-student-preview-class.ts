import { useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";

import { classLeaderboardKeys, loadLeaderboardClasses } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { readPreviewClassId, resolvePreviewClass, withPreviewClass } from "@/features/elearning/student-dashboard/utils/student-preview-class";

/** Teacher preview: the teacher's own classes (same list as the Thi đua page) and the one chosen in `?previewClass=`. */
export function useStudentPreviewClass(preview: boolean) {
  const location = useLocation();
  const navigate = useNavigate();
  const classes = useQuery({
    enabled: preview,
    queryKey: classLeaderboardKeys.classes("lms"),
    queryFn: ({ signal }) => loadLeaderboardClasses("lms", signal),
  });
  const previewClass = preview ? resolvePreviewClass(classes.data, readPreviewClassId(location.searchStr)) : null;
  const selectClass = (classId: string) => {
    void navigate({ href: `${location.pathname}${withPreviewClass(location.searchStr, classId)}`, replace: true });
  };
  return { classes: classes.data ?? [], previewClass, selectClass };
}

export type StudentPreviewClassState = ReturnType<typeof useStudentPreviewClass>;
