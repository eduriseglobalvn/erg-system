import { hotspotPointsOf, normalizeAnswerForSubmission } from "@/domain/quiz/quiz";
import type { AnswerPayload, Question } from "@/domain/quiz/types";

/** `localClock` (portable/offline only): there is no server, so the device clock is the reference. */
export function serverNowMs(session: { serverClockOffsetMs?: number }, nowMs = Date.now(), localClock = false) {
  if (typeof session.serverClockOffsetMs !== "number" || !Number.isFinite(session.serverClockOffsetMs)) {
    return localClock ? nowMs : null;
  }

  return nowMs + session.serverClockOffsetMs;
}

/**
 * The one clock rule, for a fresh load, a reopened attempt and a pushed change of time alike (#697):
 * the limit is the largest of the quiz's own, the minutes at start and the assignment's minutes since;
 * the clock is the earlier of the server's deadline and start + limit.
 */
export function attemptDeadlineMs(
  session: { deadlineAt?: string; serverStartedAt?: string; serverClockOffsetMs?: number; startedAt?: string; durationMinutes?: number; laterDurationMinutes?: number },
  quizSeconds: number,
  /** Portable/offline: fall back to the locally stored start time when the server never started the attempt. */
  localStart = false,
) {
  const startSeconds = Math.max(quizSeconds, (session.durationMinutes ?? 0) * 60);
  // An attempt that started with no limit at all never gets one later.
  const limitSeconds = startSeconds > 0 ? Math.max(startSeconds, (session.laterDurationMinutes ?? 0) * 60) : 0;
  const startedAt = session.serverStartedAt ? Date.parse(session.serverStartedAt) : Number.NaN;
  const limitDeadline = Number.isFinite(startedAt) && limitSeconds > 0 ? startedAt + limitSeconds * 1000 : Number.NaN;
  const serverDeadline = session.deadlineAt ? Date.parse(session.deadlineAt) : Number.NaN;
  if (Number.isFinite(serverDeadline)) {
    // Assigned without a duration, the server deadline is only the due date: the quiz's own limit still runs from the start (BUG-026).
    return Number.isFinite(limitDeadline) ? Math.min(serverDeadline, limitDeadline) : serverDeadline;
  }

  if (Number.isFinite(limitDeadline)) return limitDeadline;

  if (localStart && limitSeconds > 0) {
    const localStartedAt = session.startedAt ? Date.parse(session.startedAt) : Number.NaN;
    if (Number.isFinite(localStartedAt)) return localStartedAt + limitSeconds * 1000;
  }

  return null;
}

export function buildNormalizedAnswers(questions: Question[], drafts: Record<string, AnswerPayload>) {
  return Object.fromEntries(
    questions.map((question) => [
      question.id,
      normalizeAnswerForSubmission(question, drafts[question.id] ?? {}),
    ]),
  );
}

export function areAnswerPayloadsEqual(left?: AnswerPayload, right?: AnswerPayload) {
  if (left === right) {
    return true;
  }

  if (!left || !right) {
    return false;
  }

  return (
    left.choiceId === right.choiceId &&
    stringArraysEqual(left.choiceIds, right.choiceIds) &&
    stringArraysEqual(left.matchingOrder, right.matchingOrder) &&
    stringArraysEqual(left.matchingConnectedRows, right.matchingConnectedRows) &&
    stringArraysEqual(left.sequenceOrder, right.sequenceOrder) &&
    recordsEqual(left.matchingAssignments, right.matchingAssignments) &&
    recordsEqual(left.inlineSelections, right.inlineSelections) &&
    recordsEqual(left.textResponses, right.textResponses) &&
    recordsEqual(left.dragWordPlacements, right.dragWordPlacements) &&
    recordsEqual(left.dragDropPlacements, right.dragDropPlacements) &&
    recordsEqual(left.likertResponses, right.likertResponses) &&
    recordsEqual(left.judgementResponses, right.judgementResponses) &&
    left.numericValue === right.numericValue &&
    left.essayText === right.essayText &&
    JSON.stringify(hotspotPointsOf(left)) === JSON.stringify(hotspotPointsOf(right))
  );
}

function stringArraysEqual(left?: string[], right?: string[]) {
  if (left === right) {
    return true;
  }

  if (!left || !right || left.length !== right.length) {
    return false;
  }

  return left.every((item, index) => item === right[index]);
}

function recordsEqual(left?: Record<string, string>, right?: Record<string, string>) {
  if (left === right) {
    return true;
  }

  if (!left || !right) {
    return false;
  }

  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  if (leftKeys.length !== rightKeys.length) {
    return false;
  }

  return leftKeys.every((key) => left[key] === right[key]);
}

export function formatTimer(totalSeconds: number) {
  const safeSeconds = Math.max(Math.floor(totalSeconds), 0);
  const pad = (value: number) => String(value).padStart(2, "0");
  const days = Math.floor(safeSeconds / 86_400);
  const hours = Math.floor((safeSeconds % 86_400) / 3_600);
  const minutes = Math.floor((safeSeconds % 3_600) / 60);
  const seconds = safeSeconds % 60;
  // A deadline days away used to read as "10632:03" (BUG-019).
  if (days > 0) return `${days} ngày ${pad(hours)}:${pad(minutes)}`;
  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  return `${pad(minutes)}:${pad(seconds)}`;
}
