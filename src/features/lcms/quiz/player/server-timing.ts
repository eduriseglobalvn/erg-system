import type { LocalQuizAttemptSession } from "@/domain/quiz/quiz-runtime-types";

/** What the server says about a running attempt's time, on a resume or when asked (#697). */
export type ServerTiming = { deadlineAt?: string | null; currentDurationMinutes?: number; serverTime?: string };

export function withServerTiming(session: LocalQuizAttemptSession, timing: ServerTiming): LocalQuizAttemptSession {
  // The server's clock as it answered: the device's own may have been changed since the offset was taken.
  const serverNow = Date.parse(timing.serverTime ?? "");
  return {
    ...session,
    ...(Number.isFinite(serverNow) ? { serverClockOffsetMs: serverNow - Date.now() } : {}),
    deadlineAt: timing.deadlineAt ?? undefined,
    laterDurationMinutes: timing.currentDurationMinutes ?? session.laterDurationMinutes,
  };
}
