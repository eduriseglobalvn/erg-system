import { normalizeAnswerForSubmission } from "@/domain/quiz/quiz";
import type { AnswerPayload, Question } from "@/domain/quiz/types";

/** `localClock` (portable/offline only): there is no server, so the device clock is the reference. */
export function serverNowMs(session: { serverClockOffsetMs?: number }, nowMs = Date.now(), localClock = false) {
  if (typeof session.serverClockOffsetMs !== "number" || !Number.isFinite(session.serverClockOffsetMs)) {
    return localClock ? nowMs : null;
  }

  return nowMs + session.serverClockOffsetMs;
}

export function attemptDeadlineMs(
  session: { deadlineAt?: string; serverStartedAt?: string; serverClockOffsetMs?: number; startedAt?: string; durationMinutes?: number },
  durationSeconds: number,
  /** Portable/offline: fall back to the locally stored start time when the server never started the attempt. */
  localStart = false,
) {
  const startedAt = session.serverStartedAt ? Date.parse(session.serverStartedAt) : Number.NaN;
  const quizDeadline = Number.isFinite(startedAt) && durationSeconds > 0 ? startedAt + durationSeconds * 1000 : Number.NaN;
  const explicitDeadline = session.deadlineAt ? Date.parse(session.deadlineAt) : Number.NaN;
  if (Number.isFinite(explicitDeadline)) {
    // Assigned without a duration, the server deadline is only the due date: the quiz's own limit still runs from the start (BUG-026).
    const assignmentTimed = (session.durationMinutes ?? 0) > 0;
    return !assignmentTimed && Number.isFinite(quizDeadline) ? Math.min(explicitDeadline, quizDeadline) : explicitDeadline;
  }

  if (Number.isFinite(quizDeadline)) return quizDeadline;

  if (localStart && durationSeconds > 0) {
    const localStartedAt = session.startedAt ? Date.parse(session.startedAt) : Number.NaN;
    if (Number.isFinite(localStartedAt)) return localStartedAt + durationSeconds * 1000;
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
    left.hotspotPoint?.x === right.hotspotPoint?.x &&
    left.hotspotPoint?.y === right.hotspotPoint?.y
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
