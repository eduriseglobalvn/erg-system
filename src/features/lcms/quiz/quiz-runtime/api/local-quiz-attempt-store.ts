import type { LocalQuizAttemptSession, QuizRuntimePortal, StartAttemptResult } from "@/features/lcms/quiz/quiz-runtime/types/quiz-runtime-types";
import type { AnswerPayload } from "@/domain/quiz/types";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { createOfflineScopedJsonStore } from "@/platform/offline/offline-scoped-json-store";
import { offlineScopeKey } from "@/platform/offline/offline-outbox";

const SESSION_VERSION = 1;
const SESSION_PREFIX = "erg:local-quiz-attempt:v1:";
const sessionStore = createOfflineScopedJsonStore("quiz-attempt-sessions-v2");

type StoredSession = LocalQuizAttemptSession & {
  version: number;
};

export type LocalQuizAttemptScope = {
  accountId?: string | null;
  portal?: QuizRuntimePortal | null;
  tenantId?: string | null;
};

// Writes run one after another, so one that reads before it writes cannot undo a write still on its way.
// A write that never settles is waited for only this long: the hand-in and later answers must not hang behind it.
const WRITE_PATIENCE_MS = 3000;
let writes: Promise<unknown> = Promise.resolve();
function inOrder<T>(write: () => Promise<T>): Promise<T> {
  const next = writes.then(write);
  writes = writes.then(() => Promise.race([next.catch(() => undefined), new Promise((resolve) => setTimeout(resolve, WRITE_PATIENCE_MS))]));
  return next;
}

export const localQuizAttemptStore = {
  async getSession(assignmentId: string, quizId: string, scope?: LocalQuizAttemptScope): Promise<LocalQuizAttemptSession | null> {
    const stored = await readStoredSession(assignmentId, quizId, scope);
    if (!stored || stored.version !== SESSION_VERSION) {
      return null;
    }

    return {
      attemptId: stored.attemptId,
      accountId: stored.accountId,
      assignmentId: stored.assignmentId,
      quizId: stored.quizId,
      portal: stored.portal,
      packageHash: stored.packageHash,
      quizVersion: stored.quizVersion,
      tenantId: stored.tenantId,
      startedAt: stored.startedAt,
      updatedAt: stored.updatedAt,
      submittedAt: stored.submittedAt,
      status: stored.status,
      answers: stored.answers,
      bookmarkedQuestionIds: stored.bookmarkedQuestionIds ?? [],
      clientEvents: stored.clientEvents,
      serverStarted: stored.serverStarted ?? false,
      shuffleSeed: stored.shuffleSeed,
      startIdempotencyKey: stored.startIdempotencyKey,
      submitIdempotencyKey: stored.submitIdempotencyKey,
      serverStartedAt: stored.serverStartedAt,
      serverTimeAtStart: stored.serverTimeAtStart,
      deadlineAt: stored.deadlineAt,
      durationMinutes: stored.durationMinutes,
      laterDurationMinutes: stored.laterDurationMinutes,
      serverClockOffsetMs: stored.serverClockOffsetMs,
    };
  },

  async createSession(input: {
    accountId?: string | null;
    assignmentId: string;
    attemptId: string;
    packageHash: string;
    /** false keeps the session in memory until the server accepted the start (it is saved by markServerStarted). */
    persist?: boolean;
    portal?: QuizRuntimePortal | null;
    quizId: string;
    quizVersion: string;
    shuffleSeed?: string;
    startIdempotencyKey: string;
    submitIdempotencyKey: string;
    tenantId?: string | null;
  }): Promise<LocalQuizAttemptSession> {
    const now = new Date().toISOString();
    const session: LocalQuizAttemptSession = {
      attemptId: input.attemptId,
      accountId: normalizeAccountId(input.accountId),
      assignmentId: input.assignmentId,
      quizId: input.quizId,
      portal: normalizePortal(input.portal),
      packageHash: input.packageHash,
      quizVersion: input.quizVersion,
      tenantId: normalizeTenantId(input.tenantId),
      startedAt: now,
      updatedAt: now,
      status: "in_progress",
      answers: {},
      bookmarkedQuestionIds: [],
      clientEvents: [
        {
          id: createRuntimeKey("evt"),
          type: "attempt_started",
          createdAt: now,
          packageHash: input.packageHash,
          quizVersion: input.quizVersion,
        },
      ],
      serverStarted: false,
      shuffleSeed: input.shuffleSeed,
      startIdempotencyKey: input.startIdempotencyKey,
      submitIdempotencyKey: input.submitIdempotencyKey,
    };

    if (input.persist !== false) await this.saveSession(session);
    return session;
  },

  async saveSession(session: LocalQuizAttemptSession): Promise<void> {
    await inOrder(() => sessionStore.set(getScopeKey(session), getSessionRecordKey(session.assignmentId, session.quizId), {
      ...session,
      version: SESSION_VERSION,
    }));
  },

  /**
   * A change of time from the server: only the time goes onto what is stored now. The caller's session may be
   * older than that (an answer, a mark, a hand-in still being written), so nothing else of it is kept.
   */
  async saveTiming({ assignmentId, attemptId, deadlineAt, laterDurationMinutes, quizId, ...scope }: LocalQuizAttemptSession): Promise<void> {
    const scopeKey = getScopeKey(scope);
    const recordKey = getSessionRecordKey(assignmentId, quizId);
    await inOrder(async () => {
      const stored = await sessionStore.get<StoredSession>(scopeKey, recordKey);
      if (stored?.attemptId === attemptId) await sessionStore.set(scopeKey, recordKey, { ...stored, deadlineAt, laterDurationMinutes });
    });
  },

  async saveAnswer(
    session: LocalQuizAttemptSession,
    questionId: string,
    answer: AnswerPayload,
  ): Promise<LocalQuizAttemptSession> {
    const now = new Date().toISOString();
    const nextSession: LocalQuizAttemptSession = {
      ...session,
      answers: {
        ...session.answers,
        [questionId]: answer,
      },
      clientEvents: [
        ...session.clientEvents,
        {
          id: createRuntimeKey("evt"),
          type: "answer_changed",
          createdAt: now,
          questionId,
        },
      ],
      status: session.status === "submit_failed" ? "in_progress" : session.status,
      updatedAt: now,
    };

    await this.saveSession(nextSession);
    return nextSession;
  },

  async toggleBookmark(
    session: LocalQuizAttemptSession,
    questionId: string,
  ): Promise<LocalQuizAttemptSession> {
    const bookmarkedQuestionIds = session.bookmarkedQuestionIds.includes(questionId)
      ? session.bookmarkedQuestionIds.filter((id) => id !== questionId)
      : [...session.bookmarkedQuestionIds, questionId];

    const now = new Date().toISOString();
    const nextSession: LocalQuizAttemptSession = {
      ...session,
      bookmarkedQuestionIds,
      updatedAt: now,
      clientEvents: [
        ...session.clientEvents,
        {
          id: createRuntimeKey("evt"),
          type: "bookmark_toggled",
          createdAt: now,
          questionId,
          bookmarked: bookmarkedQuestionIds.includes(questionId),
        },
      ],
    };

    await this.saveSession(nextSession);
    return nextSession;
  },

  async markSubmitting(session: LocalQuizAttemptSession): Promise<LocalQuizAttemptSession> {
    return this.saveWithStatus(session, "submitting");
  },

  async markSubmitFailed(
    session: LocalQuizAttemptSession,
    reason: string,
  ): Promise<LocalQuizAttemptSession> {
    return this.saveWithStatus(session, "submit_failed", {
      type: "submit_failed",
      reason,
    });
  },

  async markSubmitted(
    session: LocalQuizAttemptSession,
    submittedAt: string,
  ): Promise<LocalQuizAttemptSession> {
    return this.saveWithStatus(
      {
        ...session,
        submittedAt,
      },
      "submitted",
      {
        id: createRuntimeKey("evt"),
        type: "attempt_submitted",
        submittedAt,
      },
    );
  },

  async markServerStarted(
    session: LocalQuizAttemptSession,
    result: StartAttemptResult,
  ): Promise<LocalQuizAttemptSession> {
    const now = new Date().toISOString();
    const policy = result.policySnapshot;
    const serverStartedAt = policy?.startedAt ?? result.startedAt;
    const serverTimeAtStart = policy?.serverTimeAtStart ?? serverStartedAt;
    // serverTime is the server clock now; serverTimeAtStart is when the attempt first started, minutes ago on a resume.
    const clockSample = policy?.serverTime ?? serverTimeAtStart;
    const serverTimeMs = clockSample ? Date.parse(clockSample) : Number.NaN;
    const serverClockOffsetMs = Number.isFinite(serverTimeMs) ? serverTimeMs - Date.now() : undefined;
    const checkedHere = new Set(session.clientEvents.filter((event) => event.type === "answer_graded").map((event) => event.questionId));
    const checkedElsewhere = (result.checkedQuestionIds ?? []).filter((questionId) => !checkedHere.has(questionId));
    // A checked answer is final on the server, whatever this browser holds.
    const checkedAnswers = Object.fromEntries(checkedElsewhere.flatMap((questionId) => (result.answers?.[questionId] ? [[questionId, result.answers[questionId]]] : [])));
    const nextSession: LocalQuizAttemptSession = {
      ...session,
      // The server's saved drafts fill in what this browser lost (reload elsewhere, cleared storage); local answers are newer.
      answers: { ...result.answers, ...session.answers, ...checkedAnswers },
      attemptId: result.attemptId,
      serverStarted: true,
      startedAt: serverStartedAt ?? session.startedAt,
      updatedAt: now,
      ...(serverStartedAt ? { serverStartedAt } : {}),
      ...(serverTimeAtStart ? { serverTimeAtStart } : {}),
      ...(policy?.deadlineAt ? { deadlineAt: policy.deadlineAt } : {}),
      ...(policy?.durationMinutes ? { durationMinutes: policy.durationMinutes } : {}),
      ...(serverClockOffsetMs !== undefined ? { serverClockOffsetMs } : {}),
      ...(policy?.currentDurationMinutes !== undefined ? { laterDurationMinutes: policy.currentDurationMinutes } : {}),
      clientEvents: [
        ...session.clientEvents,
        {
          id: createRuntimeKey("evt"),
          type: "server_attempt_started",
          createdAt: now,
          serverStartedAt,
          serverTimeAtStart,
        },
        ...checkedElsewhere.map((questionId) => ({ id: createRuntimeKey("evt"), type: "answer_graded" as const, createdAt: now, questionId })),
      ],
    };

    await this.saveSession(nextSession);
    return nextSession;
  },

  async clearSession(assignmentId: string, quizId: string): Promise<void> {
    await inOrder(() => sessionStore.remove(getScopeKey(), getSessionRecordKey(assignmentId, quizId)));
    removeLegacyLocalStorage(assignmentId, quizId);
  },

  async clearScopedSession(assignmentId: string, quizId: string, scope: LocalQuizAttemptScope): Promise<void> {
    await inOrder(() => sessionStore.remove(getScopeKey(scope), getSessionRecordKey(assignmentId, quizId)));
    removeLegacyLocalStorage(assignmentId, quizId, scope);
  },

  async clearSessionsForQuiz(quizId: string): Promise<void> {
    await sessionStore.clearAll();
    removeLegacyLocalStorage(undefined, quizId);
  },

  async clearAllSessions(): Promise<void> {
    await sessionStore.clearAll();
    removeLegacyLocalStorage();
  },

  async saveWithStatus(
    session: LocalQuizAttemptSession,
    status: LocalQuizAttemptSession["status"],
    event?: Record<string, unknown>,
  ): Promise<LocalQuizAttemptSession> {
    const now = new Date().toISOString();
    const nextSession: LocalQuizAttemptSession = {
      ...session,
      status,
      updatedAt: now,
      clientEvents: event
        ? [
            ...session.clientEvents,
          {
            id: createRuntimeKey("evt"),
            createdAt: now,
            ...event,
          },
          ]
        : session.clientEvents,
    };

    await this.saveSession(nextSession);
    return nextSession;
  },
};

async function readStoredSession(assignmentId: string, quizId: string, scope?: LocalQuizAttemptScope) {
  const scopeKey = getScopeKey(scope ?? {});
  const recordKey = getSessionRecordKey(assignmentId, quizId);
  const secureSession = await sessionStore.get<StoredSession>(scopeKey, recordKey);
  if (secureSession) return secureSession;

  const legacySession = readLegacyJson<StoredSession>(getLegacySessionKey(assignmentId, quizId, scope));
  if (!legacySession) return null;

  // One-time migration: legacy localStorage is never used as the active store.
  await sessionStore.set(scopeKey, recordKey, legacySession);
  removeLegacyLocalStorage(assignmentId, quizId, scope);
  return legacySession;
}

export function createRuntimeKey(prefix: string) {
  const randomId =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

  return `${prefix}_${randomId}`;
}

function getScopeKey(scope?: { tenantId?: string | null; portal?: QuizRuntimePortal | null; accountId?: string | null }) {
  return offlineScopeKey({
    tenantId: normalizeTenantId(scope?.tenantId),
    accountId: normalizeAccountId(scope?.accountId),
    workspace: normalizePortal(scope?.portal),
  });
}

function getSessionRecordKey(assignmentId: string, quizId: string) {
  return `attempt:${assignmentId}:${quizId}`;
}

function getLegacySessionKey(assignmentId: string, quizId: string, scope?: LocalQuizAttemptScope) {
  if (scope) {
    return `${SESSION_PREFIX}${normalizeTenantId(scope.tenantId)}:${normalizePortal(scope.portal)}:${normalizeAccountId(scope.accountId)}:${assignmentId}:${quizId}`;
  }
  return `${SESSION_PREFIX}${assignmentId}:${quizId}`;
}

function normalizeTenantId(tenantId: LocalQuizAttemptScope["tenantId"]) {
  return tenantId?.trim() || getDefaultTenantId();
}

function normalizePortal(portal: LocalQuizAttemptScope["portal"]) {
  return portal ?? "elearning";
}

function normalizeAccountId(accountId: LocalQuizAttemptScope["accountId"]) {
  return accountId?.trim() || "anonymous";
}

function readLegacyJson<T>(key: string): T | null {
  if (!canUseLocalStorage()) {
    return null;
  }

  try {
    const rawValue = window.localStorage.getItem(key);
    return rawValue ? (JSON.parse(rawValue) as T) : null;
  } catch {
    return null;
  }
}

function canUseLocalStorage() {
  return typeof window !== "undefined" && Boolean(window.localStorage);
}

function removeLegacyLocalStorage(assignmentId?: string, quizId?: string, scope?: LocalQuizAttemptScope) {
  if (!canUseLocalStorage()) return;
  for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
    const key = window.localStorage.key(index);
    if (!key?.startsWith(SESSION_PREFIX)) continue;
    if (assignmentId && quizId && scope) {
      if (key !== getLegacySessionKey(assignmentId, quizId, scope)) continue;
    } else if (assignmentId && quizId) {
      if (key !== getLegacySessionKey(assignmentId, quizId)) continue;
    } else if (quizId && !key.endsWith(`:${quizId}`)) {
      continue;
    }
    window.localStorage.removeItem(key);
  }
}
