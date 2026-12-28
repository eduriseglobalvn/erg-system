import { getCurrentAccountId } from "@/platform/auth/api/auth-storage";

import { updateLessonLogEntry, type ClassLogPeriod } from "../api/class-log-api";
import { unanswered } from "../api/queued-confirms";
import { periodKey } from "../domain/class-log-cache";

export type EntryPatch = { actualPeriod?: number; extraPeriods?: number[]; comment?: string; /** Version of the row when the edit began. */ baseVersion?: number };
export type EntryDrafts = Record<string, EntryPatch>;

const storageKey = () => `erg:lesson-log-drafts:${getCurrentAccountId()}`;

/** Edits of «Tiết thực tế» and «Nhận xét» the server has not confirmed yet, kept per account across a reload. */
export function readEntryDrafts(): EntryDrafts {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(storageKey()) ?? "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as EntryDrafts) : {};
  } catch {
    return {};
  }
}

export function writeEntryDrafts(drafts: EntryDrafts): void {
  try {
    if (Object.keys(drafts).length) window.localStorage.setItem(storageKey(), JSON.stringify(drafts));
    else window.localStorage.removeItem(storageKey());
  } catch {
    // Storage blocked: the edit still lives on screen and is sent from there.
  }
}

/** A whole draft: the server takes every field at once, so one kept on the device must not depend on the row still being loaded. */
export const draftOf = (period: ClassLogPeriod, patch: EntryPatch, kept?: EntryPatch): EntryPatch => ({
  actualPeriod: period.actualPeriod, baseVersion: period.version, comment: period.comment ?? "", extraPeriods: [...(period.extraPeriods ?? [])], ...kept, ...patch,
});

export function keepEntryDraft(period: ClassLogPeriod, patch: EntryPatch): void {
  const drafts = readEntryDrafts();
  const key = periodKey(period);
  writeEntryDrafts({ ...drafts, [key]: draftOf(period, patch, drafts[key]) });
}

let editors = 0;
const refused = new Set<string>();

/** The week editor sends its own drafts while it is on screen. Returns the release. */
export function claimEntryDrafts(): () => void {
  editors += 1;
  return () => { editors -= 1; };
}

/** Sends the kept edits when no editor is open. A refused one stays for the teacher; the result says whether that just happened. */
export async function replayEntryDrafts(): Promise<{ refused: number; sent: number }> {
  const result = { refused: 0, sent: 0 };
  for (const [key, draft] of Object.entries(readEntryDrafts())) {
    if (editors > 0 || !navigator.onLine) break;
    const [eventId = "", date = "", periodNo] = key.split("|");
    if (refused.has(key) || draft.actualPeriod === undefined) continue;
    try {
      await updateLessonLogEntry({ actualPeriod: draft.actualPeriod, comment: draft.comment, date, eventId, expectedVersion: draft.baseVersion, extraPeriods: draft.extraPeriods, periodNo: Number(periodNo) });
    } catch (error) {
      if (unanswered(error)) break;
      refused.add(key);
      result.refused += 1;
      continue;
    }
    const { [key]: _sent, ...rest } = readEntryDrafts();
    writeEntryDrafts(rest);
    result.sent += 1;
  }
  return result;
}
