import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { approveLessonLogWeek, declineLessonLogReopen, loadReopenRequests, loadReview, loadReviewChanges, reopenLessonLogWeek, type ClassLogWeekKey } from "../api/class-log-api";
import { classLogQueryKeys } from "../api/class-log-query-keys";
import { lessonLogErrorText } from "../domain/class-log-copy";

/** The week's logs of one school, of one teacher, or of every school in the user's scope when neither is picked. */
export function useReview(weekStart: string, schoolId: string, teacherId: string) {
  const query = useQuery({
    queryKey: classLogQueryKeys.review(weekStart, schoolId, teacherId),
    queryFn: ({ signal }) => loadReview({ weekStart, schoolId, teacherId }, signal),
    staleTime: 15_000,
  });
  return { reviews: query.data ?? [], isError: query.isError, isPending: query.isPending, refetch: () => void query.refetch() };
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
