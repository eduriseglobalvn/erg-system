import type { QueryClient } from "@tanstack/react-query";

import { createOfflineTeachingCommandAdapter } from "@/features/lms/offline-teaching";
import type { OfflineMutation } from "@/platform/offline";

import { saveAttendanceAndLog } from "./attendance-api";
import { clearDraft, readDraft } from "./attendance-draft";
import { ATTENDANCE_LOG_ENTITY, attendanceOfflinePolicy, classifyReplayError } from "./attendance-offline";
import { periodKey, type SaveAttendanceAndLogInput } from "./attendance-model";

export type OutboxScope = { accountId: string; tenantId: string };
type Outbox = ReturnType<typeof createOfflineTeachingCommandAdapter>;

export const attendanceOutboxKey = (accountId: string) => ["class-log", "attendance-outbox", accountId] as const;

// One per account: an outbox keeps its records in memory, so two of them (the page and the shell) would overwrite each other.
const outboxes = new Map<string, Outbox>();

export function attendanceOutbox({ accountId, tenantId }: OutboxScope): Outbox | null {
  if (accountId === "anonymous") return null;
  const key = `${tenantId}:${accountId}`;
  let outbox = outboxes.get(key);
  if (!outbox) {
    outbox = createOfflineTeachingCommandAdapter({ capability: attendanceOfflinePolicy({ accountId, tenantId }), scope: { accountId, tenantId, workspace: "TEACHER" } });
    outboxes.set(key, outbox);
  }
  return outbox;
}

const waiting = (entry: OfflineMutation) => entry.status === "pending" || entry.status === "retrying" || entry.status === "sending";

export type UnsentAttendance = { id: string; input: SaveAttendanceAndLogInput; reason: string };

/** Saves still waiting for the network, and the ones the server refused: those stay on the device until the teacher decides. */
export async function readAttendanceQueue(scope: OutboxScope): Promise<{ refused: UnsentAttendance[]; waiting: string[] }> {
  const entries = ((await attendanceOutbox(scope)?.list()) ?? []).filter((entry) => entry.entityType === ATTENDANCE_LOG_ENTITY);
  return {
    refused: entries
      .filter((entry) => entry.status === "failed" || entry.status === "conflict")
      .map((entry) => ({ id: entry.id, input: entry.payload as unknown as SaveAttendanceAndLogInput, reason: entry.conflict?.code ?? entry.lastError ?? "" })),
    waiting: entries.filter(waiting).map((entry) => entry.entityId),
  };
}

/** Only the newest save of a period may be sent: an older one would meet a version it no longer knows, or undo the newer one. */
export async function dropOlderSaves(outbox: Outbox, entityId: string, keepId?: string) {
  for (const entry of await outbox.list()) {
    if (entry.entityId === entityId && entry.id !== keepId && entry.status !== "sending") await outbox.discard(entry.id);
  }
}

/** Sends what is waiting; resolves to how many saves the server refused this time. */
export async function replayAttendance(scope: OutboxScope, queryClient: QueryClient): Promise<number> {
  const outbox = attendanceOutbox(scope);
  if (!outbox) return 0;
  const summary = await outbox.replay(async (mutation) => {
    const input = mutation.payload as unknown as SaveAttendanceAndLogInput;
    try {
      await saveAttendanceAndLog({ ...input, expectedVersion: mutation.expectedVersion });
      // Something typed after this save was queued is still unsaved: only the draft this save came from goes.
      const draft = readDraft(scope.accountId, periodKey(input));
      if (draft && draft.at <= mutation.createdAt) clearDraft(scope.accountId, periodKey(input));
      return { kind: "succeeded" as const };
    } catch (error) {
      return classifyReplayError(error, mutation);
    }
  }, { isOnline: () => navigator.onLine });
  if (summary.processed > 0) await queryClient.invalidateQueries({ queryKey: attendanceOutboxKey(scope.accountId) });
  if (summary.succeeded > 0) await queryClient.invalidateQueries({ queryKey: ["class-log"] });
  return summary.conflicts + summary.failed;
}
