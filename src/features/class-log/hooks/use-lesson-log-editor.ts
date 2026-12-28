import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { updateLessonLogEntry, type ClassLogPeriod, type ClassLogWeek } from "../api/class-log-api";
import { classLogQueryKeys } from "../api/class-log-query-keys";
import { unanswered } from "../api/queued-confirms";
import { lessonLogErrorKind, lessonLogErrorText } from "../domain/class-log-copy";
import { findPeriod, periodKey, replacePeriod } from "../domain/class-log-cache";
import { claimEntryDrafts, draftOf, readEntryDrafts, writeEntryDrafts, type EntryDrafts, type EntryPatch } from "./lesson-log-drafts";

export const AUTOSAVE_DELAY_MS = 600;
const BUSY_RETRY_MS = 300;
const OFFLINE_RETRY_MS = 20_000;

/**
 * Autosave of "Tiết thực tế" and "Nhận xét": edits show at once from a draft, are sent 600 ms after the last
 * keystroke with the version the row was read at, and the draft is dropped once the server copy has it. A draft that could
 * not be sent stays, on screen and on the device: it is tried again when the network is back or the week is opened again.
 */
export function useLessonLogEditor(weekKey: readonly unknown[], week: ClassLogWeek | undefined) {
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState<EntryDrafts>(readEntryDrafts);
  const draftsRef = useRef(drafts);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const busy = useRef(new Set<string>());
  const stale = useRef(new Set<string>());
  const weekKeyRef = useRef(weekKey);
  useEffect(() => { weekKeyRef.current = weekKey; });
  const sendRef = useRef<(key: string) => Promise<void>>(async () => {});

  const commitDrafts = useCallback((next: EntryDrafts) => {
    draftsRef.current = next;
    writeEntryDrafts(next);
    setDrafts(next);
  }, []);

  const dropDraft = useCallback((key: string) => {
    const rest = { ...draftsRef.current };
    delete rest[key];
    commitDrafts(rest);
  }, [commitDrafts]);

  const send = useCallback(async (key: string) => {
    timers.current.delete(key);
    const patch = draftsRef.current[key];
    const period = findPeriod(queryClient.getQueryData<ClassLogWeek>(weekKeyRef.current), key);
    if (!patch || !period) return;
    if (busy.current.has(key)) {
      timers.current.set(key, setTimeout(() => void sendRef.current(key), BUSY_RETRY_MS));
      return;
    }
    const actualPeriod = patch.actualPeriod ?? period.actualPeriod;
    const extraPeriods = patch.extraPeriods ?? period.extraPeriods ?? [];
    const comment = patch.comment ?? period.comment ?? "";
    busy.current.add(key);
    try {
      const saved = await updateLessonLogEntry({
        eventId: period.eventId, date: period.date, periodNo: period.periodNo, actualPeriod, extraPeriods, comment, expectedVersion: patch.baseVersion ?? period.version,
      });
      queryClient.setQueryData<ClassLogWeek>(weekKeyRef.current, (week) => (week ? replacePeriod(week, saved) : week));
      const current = draftsRef.current[key];
      const rest = { ...draftsRef.current };
      // Keep whatever was typed while the request was in flight; it has its own timer.
      const remaining: EntryPatch = {
        ...(current?.actualPeriod !== undefined && current.actualPeriod !== actualPeriod ? { actualPeriod: current.actualPeriod } : {}),
        ...(current?.extraPeriods !== undefined && current.extraPeriods.join() !== extraPeriods.join() ? { extraPeriods: current.extraPeriods } : {}),
        ...(current?.comment !== undefined && current.comment !== comment ? { comment: current.comment } : {}),
      };
      if (Object.keys(remaining).length) rest[key] = draftOf(saved, remaining); else delete rest[key];
      commitDrafts(rest);
      void queryClient.invalidateQueries({ queryKey: classLogQueryKeys.all });
    } catch (error) {
      if (unanswered(error)) {
        toast.warning("Chưa gửi được sổ đầu bài. Nội dung vẫn giữ trên máy và sẽ tự gửi lại.", { id: "lesson-log-unsent" });
        if (!timers.current.has(key)) timers.current.set(key, setTimeout(() => void sendRef.current(key), OFFLINE_RETRY_MS));
        return;
      }
      void queryClient.invalidateQueries({ queryKey: classLogQueryKeys.all });
      const typed = patch.comment ? `Nhận xét bạn vừa nhập: «${patch.comment}»` : undefined;
      if (lessonLogErrorKind(error) === "STALE_VERSION") {
        stale.current.add(key); // no more tries by itself: the teacher chooses
        toast.error("Tiết này vừa được sửa ở nơi khác nên chưa lưu bản của bạn.", {
          action: { label: "Lưu bản của tôi", onClick: () => {
            const now = findPeriod(queryClient.getQueryData<ClassLogWeek>(weekKeyRef.current), key);
            const mine = draftsRef.current[key];
            if (!now || !mine) return;
            commitDrafts({ ...draftsRef.current, [key]: { ...mine, baseVersion: now.version } });
            stale.current.delete(key);
            void sendRef.current(key);
          } },
          cancel: { label: "Lấy bản mới", onClick: () => dropDraft(key) },
          description: typed,
          duration: Infinity,
          id: `lesson-log-stale-${key}`,
        });
        return;
      }
      // Locked, closed or not the teacher's lesson: it can never be saved, so the text is handed back instead.
      toast.error(lessonLogErrorText(error), { description: typed, duration: typed ? Infinity : undefined });
      dropDraft(key);
    } finally {
      busy.current.delete(key);
    }
  }, [commitDrafts, dropDraft, queryClient]);
  useEffect(() => { sendRef.current = send; }, [send]);

  useEffect(claimEntryDrafts, []);

  // Drafts left by an earlier visit, or waiting for the network, go out once their week is on screen.
  useEffect(() => {
    if (!week) return;
    const flush = (now: boolean) => Object.keys(draftsRef.current).forEach((key) => {
      if (busy.current.has(key) || stale.current.has(key) || !findPeriod(week, key)) return;
      const timer = timers.current.get(key);
      if (timer && !now) return; // still being typed, or waiting for its next try
      if (timer) clearTimeout(timer);
      void sendRef.current(key);
    });
    const online = () => flush(true);
    flush(false);
    window.addEventListener("online", online);
    return () => window.removeEventListener("online", online);
  }, [week]);

  const edit = useCallback((period: ClassLogPeriod, patch: EntryPatch) => {
    const key = periodKey(period);
    commitDrafts({ ...draftsRef.current, [key]: draftOf(period, patch, draftsRef.current[key]) });
    const pending = timers.current.get(key);
    if (pending) clearTimeout(pending);
    timers.current.set(key, setTimeout(() => void send(key), AUTOSAVE_DELAY_MS));
  }, [commitDrafts, send]);

  useEffect(() => {
    const live = timers.current;
    // Leaving the page flushes edits still waiting for their 600 ms instead of dropping them.
    return () => [...live].forEach(([key, timer]) => { clearTimeout(timer); void send(key); });
  }, [send]);

  return { drafts, edit };
}
