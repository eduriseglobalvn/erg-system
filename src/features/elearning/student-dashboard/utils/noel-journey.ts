import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";

export const TRAIN_STOPS = 8;

export type JourneyStop = { assignment: StudentDashboardAssignment; number: number; slot: number; done: boolean };
export type NoelJourney = {
  done: number;
  total: number;
  /** Where the train stands on the eight drawn stops, 0 = before the first. */
  trainSlot: number;
  stops: JourneyStop[];
};

/**
 * One stop per assignment, handed-in ones first. The picture has eight stops: a shorter list uses the last ones, so the
 * final assignment is always "Ga Noel"; a longer list shows the eight around the train.
 */
export function noelJourney(completed: StudentDashboardAssignment[], open: StudentDashboardAssignment[]): NoelJourney {
  const passed = [...completed].sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""));
  // Overdue work is the next stop, as in the list under the picture.
  const next = [...open].sort((a, b) => Number(b.status === "overdue") - Number(a.status === "overdue"));
  const all = [...passed, ...next];
  const done = passed.length;
  const total = all.length;
  const first = Math.max(0, Math.min(done - 5, total - TRAIN_STOPS));
  const shift = Math.max(0, TRAIN_STOPS - total);
  return {
    done,
    total,
    trainSlot: done - first + shift,
    stops: all.slice(first, first + TRAIN_STOPS).map((assignment, i) => ({ assignment, done: first + i < done, number: first + i + 1, slot: i + 1 + shift })),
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
  const { done, total, stops } = journey;
  if (total === 0) return { title: "Chưa có bài nào được giao. Đoàn tàu đang đợi khách.", detail: "" };
  if (done === total) return { title: `Cả ${total} ga đã sáng đèn. Đoàn tàu đã tới Ga Noel!`, detail: "Bạn đã nộp hết bài. Nghỉ Giáng sinh vui nhé!" };
  const next = stops.find((stop) => !stop.done)?.assignment;
  const due = next?.dueLabel ? ` (${lowerFirst(next.dueLabel)})` : "";
  return { title: `Đã nộp ${done}/${total} bài.`, detail: next ? `Ga tiếp: ${next.title}${due}` : "" };
}
