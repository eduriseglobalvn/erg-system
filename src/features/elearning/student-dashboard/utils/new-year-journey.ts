import { assignmentOrder } from "@/features/elearning/student-dashboard/utils/assignment-order";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";

/** The banners show six at most; older ones are counted but not drawn. */
const SHOWN = 6;

/** With `more` still on the server the total is unknown, so nothing may claim that all is handed in. */
export function newYearJourney(completed: StudentDashboardAssignment[], open: StudentDashboardAssignment[], more = false) {
  const { passed, next } = assignmentOrder(completed, open);
  const done = passed.length;
  const first = Math.max(0, done - SHOWN);
  return {
    done,
    total: done + next.length,
    more,
    all: done > 0 && next.length === 0 && !more,
    items: passed.slice(first).map((assignment, i) => ({ assignment, n: first + i + 1 })),
    next: next[0],
  };
}

export type NewYearJourney = ReturnType<typeof newYearJourney>;

/** The words on the banner; true from the first frame, whatever the picture is still replaying. */
export function newYearCaption(journey: NewYearJourney, state: "ready" | "loading" | "failed", year: number): { title: string; detail: string } {
  if (state === "loading") return { title: "Đang xem bài tập", detail: "Đợi một chút nhé." };
  if (state === "failed") return { title: "Chưa tải được bài tập", detail: "Tải lại trang sau ít phút nhé." };
  const { done, total, more, all } = journey;
  if (total === 0) return { title: "Chưa có bài được giao", detail: "Khi có bài, sẽ hiện ở đây." };
  const title = `Đã nộp ${done}/${total} bài${more ? " gần nhất" : ""}`;
  if (all) return { title, detail: `Đủ bài rồi. Chào ${year}!` };
  return { title, detail: journey.next ? "" : "Các bài cũ hơn nằm trong mục Bài tập." };
}
