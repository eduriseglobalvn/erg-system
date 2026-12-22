import type { QuizJourney, QuizStop } from "@/domain/seasonal/quiz-season";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";

const TRAIN_STOPS = 8;

/** `trainSlot`: where the train stands on the eight drawn stops, 0 = before the first. */
export type NoelJourney = Omit<QuizJourney, "stops"> & { stops: (QuizStop & { assignment: StudentDashboardAssignment })[] };

/**
 * One stop per assignment, handed-in ones first. The picture has eight stops: a shorter list uses the last ones, so the
 * final assignment is always "Ga Noel"; a longer list shows the eight around the train. With `more` still on the server
 * the total is unknown, so Ga Noel stays empty and nothing claims to have reached it.
 */
export function noelJourney(completed: StudentDashboardAssignment[], open: StudentDashboardAssignment[], more = false): NoelJourney {
  const passed = [...completed].sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""));
  // Overdue work is the next stop, as in the list under the picture.
  const next = [...open].sort((a, b) => Number(b.status === "overdue") - Number(a.status === "overdue"));
  const all = [...passed, ...next];
  const done = passed.length;
  const total = all.length;
  const room = more ? TRAIN_STOPS - 1 : TRAIN_STOPS;
  const first = Math.max(0, Math.min(done - 5, total - room));
  const shift = Math.max(0, room - total);
  return {
    done,
    total,
    more,
    trainSlot: done - first + shift,
    stops: all.slice(first, first + room).map((assignment, i) => ({ assignment, done: first + i < done, number: first + i + 1, slot: i + 1 + shift })),
  };
}

/** The same journey as it stood when only `done` assignments were handed in, for the roll forward. */
export function journeyAt(journey: NoelJourney, done: number): NoelJourney {
  if (done >= journey.done) return journey;
  return {
    ...journey,
    done,
    trainSlot: Math.max(0, journey.trainSlot - (journey.done - done)),
    stops: journey.stops.map((stop) => ({ ...stop, done: stop.number <= done })),
  };
}

const lowerFirst = (text: string) => text.charAt(0).toLocaleLowerCase("vi") + text.slice(1);

/** The progress line written on the picture: a bold title, then the detail. */
export function journeyCaption(journey: NoelJourney, state: "ready" | "loading" | "failed"): { title: string; detail: string } {
  if (state === "loading") return { title: "Đoàn tàu Noel đang trên đường tới.", detail: "" };
  if (state === "failed") return { title: "Chưa tải được bài tập. Đoàn tàu đang đợi ở ga.", detail: "" };
  const { done, total, stops, more } = journey;
  if (total === 0) return { title: "Chưa có bài nào được giao. Đoàn tàu đang đợi khách.", detail: "" };
  if (done === total && !more) return { title: `Cả ${total} ga đã sáng đèn. Đoàn tàu đã tới Ga Noel!`, detail: "Bạn đã nộp hết bài. Nghỉ Giáng sinh vui nhé!" };
  const next = stops.find((stop) => !stop.done)?.assignment;
  const due = next?.dueLabel ? ` (${lowerFirst(next.dueLabel)})` : "";
  return { title: `Đã nộp ${done}/${total} bài${more ? " gần nhất" : ""}.`, detail: next ? `Ga tiếp: ${next.title}${due}` : "Các bài cũ hơn nằm trong mục Bài tập." };
}
