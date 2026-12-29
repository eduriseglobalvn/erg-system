import { queryOptions } from "@tanstack/react-query";

import { loadClassScoreBoard } from "@/features/lms/api/lms-class-score-board-api";

export const classScoreBoardKey = (classId?: string) => ["lms", "class-score-board", classId] as const;

/** One class's score board; every screen that shows a part of it shares this cache entry. */
export const classScoreBoardQuery = (classId?: string) => queryOptions({
  queryFn: ({ signal }) => loadClassScoreBoard(classId ?? "", signal),
  queryKey: classScoreBoardKey(classId),
});
