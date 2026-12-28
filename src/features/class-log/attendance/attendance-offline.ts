import type { BackendOfflineTeachingPolicySnapshot } from "@/features/lms/offline-teaching";
import type { OfflineMutation, OfflineSendOutcome } from "@/platform/offline";

import { attendanceErrorCode } from "./attendance-copy";
import { saveIdempotencyKey, toJsonPayload, type SaveAttendanceAndLogInput } from "./attendance-model";

export const ATTENDANCE_LOG_OPERATION = "attendance.saveAndLog";
export const ATTENDANCE_LOG_ENTITY = "attendance-log";
const POLICY_TTL_MS = 30 * 24 * 60 * 60 * 1000; // as long as a tab can stay open

/**
 * BE does not publish a teaching offline policy yet. The save is safe to queue (the server checks the
 * period version and ownership on replay), so the grant for this single operation is issued locally per account.
 * shortcut: client-issued grant, replace with the server policy envelope once BE publishes it.
 */
export function attendanceOfflinePolicy(scope: { accountId: string; tenantId: string }, nowMs = Date.now()): BackendOfflineTeachingPolicySnapshot {
  return {
    accountId: scope.accountId,
    capabilityId: "teacher-attendance-log",
    expiresAt: new Date(nowMs + POLICY_TTL_MS).toISOString(),
    issuedAt: new Date(nowMs).toISOString(),
    offlineAllowed: true,
    operations: [ATTENDANCE_LOG_OPERATION],
    tenantId: scope.tenantId,
    workspace: "TEACHER",
  };
}

export function attendanceCommand(input: SaveAttendanceAndLogInput) {
  return {
    entityId: `${input.eventId}:${input.date}:${input.periodNo}`,
    entityType: ATTENDANCE_LOG_ENTITY,
    expectedVersion: input.expectedVersion,
    // The time makes each save its own record: going back to an earlier content must be sent again, not matched to the old one.
    idempotencyKey: `${saveIdempotencyKey(input)}:${Date.now().toString(36)}`,
    operation: ATTENDANCE_LOG_OPERATION,
    payload: toJsonPayload(input),
  };
}

const REFUSED = new Set(["ACTUAL_PERIOD_OUT_OF_RANGE", "MONTH_CLOSED", "NOT_TEACHER_OF_PERIOD", "PERIOD_NOT_HAPPENED", "WEEK_LOCKED"]);

/** Replay verdict per queued save: stale/closed/foreign periods will never succeed, so they stop as conflicts. */
export function classifyReplayError(error: unknown, mutation: Pick<OfflineMutation, "entityId" | "entityType" | "idempotencyKey" | "operationId">): OfflineSendOutcome {
  const code = attendanceErrorCode(error);
  if (code === "STALE_VERSION" || code === "STALE_ATTENDANCE") {
    return { conflict: { code, entityId: mutation.entityId, entityType: mutation.entityType, idempotencyKey: mutation.idempotencyKey, operationId: mutation.operationId, retryable: false }, kind: "conflict" };
  }
  if (code && REFUSED.has(code)) {
    return { kind: "failed", reason: code };
  }
  // Offline, timed out, signed out: nothing is wrong with the save, however many times it takes.
  const status = (error as { status?: unknown } | null)?.status;
  const unreachable = typeof status !== "number" || status === 0 || status === 401 || status === 408 || status === 429 || status >= 500;
  return { kind: "retry", reason: code ?? "NETWORK", unreachable };
}
