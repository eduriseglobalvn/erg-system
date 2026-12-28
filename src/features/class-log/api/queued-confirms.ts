import { todayInput } from "@/domain/formatters/format-date";
import { getCurrentAccountId } from "@/platform/auth/api/auth-storage";

import { confirmLessonLogWeek } from "./class-log-api";

/** «Xác nhận» pressed without a network: kept per account and sent once online, the same day only. */
type QueuedConfirm = { date: string; weekStart: string };

const storageKey = (accountId: string) => `erg:queued-week-confirms:${accountId}`;

function read(accountId: string): QueuedConfirm[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(storageKey(accountId)) ?? "[]");
    return Array.isArray(parsed) ? (parsed as QueuedConfirm[]) : [];
  } catch {
    return [];
  }
}

function write(accountId: string, items: readonly QueuedConfirm[]): boolean {
  try {
    window.localStorage.setItem(storageKey(accountId), JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export function queueConfirm(weekStart: string): boolean {
  const accountId = getCurrentAccountId();
  return write(accountId, [...read(accountId).filter((item) => item.weekStart !== weekStart), { date: todayInput(), weekStart }]);
}

export type ConfirmReplay = { confirmed: string[]; refused: string[] };

/**
 * A confirm covers every lesson taught so far, so one from an earlier day is not sent: by now it would also confirm lessons
 * the teacher had not seen. Those weeks, and the ones the server refuses, come back as `refused` for the teacher to look at.
 */
export async function replayConfirms(): Promise<ConfirmReplay> {
  const accountId = getCurrentAccountId();
  const result: ConfirmReplay = { confirmed: [], refused: [] };
  if (!navigator.onLine) return result;
  for (const item of read(accountId)) {
    if (item.date === todayInput()) {
      try {
        await confirmLessonLogWeek(item.weekStart);
        result.confirmed.push(item.weekStart);
      } catch (error) {
        if (unanswered(error)) return result;
        result.refused.push(item.weekStart);
      }
    } else {
      result.refused.push(item.weekStart);
    }
    write(accountId, read(accountId).filter((left) => left.weekStart !== item.weekStart));
  }
  return result;
}

/** The server never answered, or could not work: the same request may succeed later. */
export function unanswered(error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status !== "number" || status === 0 || status === 408 || status >= 500;
}
