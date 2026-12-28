import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { approveLessonLogWeek, declineLessonLogReopen, loadReopenRequests, loadReview, loadReviewChanges, reopenLessonLogWeek, type ClassLogWeekKey } from "../api/class-log-api";
import { classLogQueryKeys } from "../api/class-log-query-keys";
import { lessonLogErrorText } from "../domain/class-log-copy";
import { useLessonReportMatrix } from "./lesson-report-query";

/**
 * The week's logs of one school, of one teacher, or of every school when neither is picked.
 * shortcut: the server needs a school or a teacher, so "every school" is one request per school of the week's matrix; drop the fan-out when lessonLogReview accepts neither.
 */
export function useReview(weekStart: string, schoolId: string, teacherId: string) {
  const everySchool = !schoolId && !teacherId;
  const matrix = useLessonReportMatrix(weekStart);
  const schoolIds = everySchool ? [...new Set(matrix.data?.rows.map((r) => r.schoolId))] : [schoolId];
  const queries = useQueries({
    queries: schoolIds.map((id) => ({
      queryKey: classLogQueryKeys.review(weekStart, id, teacherId),
      queryFn: ({ signal }: { signal: AbortSignal }) => loadReview({ weekStart, schoolId: id, teacherId }, signal),
      staleTime: 15_000,
    })),
  });
  const all = everySchool ? [matrix, ...queries] : queries;
  return {
    reviews: queries.flatMap((q) => q.data ?? []),
    isError: all.some((q) => q.isError),
    isPending: all.some((q) => q.isPending),
    refetch: () => all.filter((q) => q.isError).forEach((q) => void q.refetch()),
  };
}

export const useReviewChanges = (key: ClassLogWeekKey) =>
  useQuery({
    queryKey: classLogQueryKeys.reviewChanges(key.weekStart, key.schoolId, key.teacherId),
    queryFn: ({ signal }) => loadReviewChanges(key, signal),
    staleTime: 15_000,
  });

export const useReopenRequests = () =>
  useQuery({ queryKey: classLogQueryKeys.reopenRequests, queryFn: ({ signal }) => loadReopenRequests(signal), staleTime: 15_000 });

export type WeekDecision = "approve" | "reopen" | "decline";

const run = { approve: (key: ClassLogWeekKey) => approveLessonLogWeek(key), reopen: reopenLessonLogWeek, decline: declineLessonLogReopen };
const done: Record<WeekDecision, string> = { approve: "Đã xác nhận và khoá sổ.", reopen: "Đã mở lại sổ.", decline: "Đã từ chối yêu cầu sửa." };

export function useDecideWeek() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ decision, key, note }: { decision: WeekDecision; key: ClassLogWeekKey; note: string }) => run[decision](key, note),
    onSuccess: (_, { decision }) => { toast.success(done[decision]); },
    onError: (error) => { toast.error(lessonLogErrorText(error)); },
    onSettled: () => queryClient.invalidateQueries({ queryKey: classLogQueryKeys.all }),
  });
}
