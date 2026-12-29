import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { loadOfficeExam, officeExamKeys, saveOfficeExam } from "@/features/lms/office-exams/office-exam-api";
import type { EditableProject, ExamDraft, ExamInfo, ExamProject } from "@/features/lms/office-exams/office-exam-types";
import { ApiClientError } from "@/lib/api-client";

const SAVE_AFTER_MS = 700;
const TRIAL_POLL_MS = 3_000;

const editable = ({ id, title, tasks }: EditableProject): EditableProject => ({ id, title, tasks });
const isConflict = (error: unknown) => error instanceof ApiClientError && error.status === 409;

/** The teacher's unsaved text over what the server holds (files, suggestions). */
export function mergeProjects(server: ExamProject[], edits: EditableProject[] | null): ExamProject[] {
  if (!edits) return server;
  const stored = new Map(server.map((project) => [project.id, project]));
  return edits.map((edit) => ({ ...(stored.get(edit.id) ?? { starter: null, answer: null, extras: [], suggestions: [] }), ...edit }));
}

/**
 * One draft with autosave. Every write goes through one queue, so an upload never races a save for the version number.
 * `waitingForTrial`: ERG Exam is running next to the browser and will change the draft on the server.
 */
export function useExamEditor(id: string, waitingForTrial: boolean) {
  const client = useQueryClient();
  const key = officeExamKeys.draft(id);
  const [edits, setEdits] = useState<EditableProject[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const latest = useRef<EditableProject[] | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => loadOfficeExam(id, signal),
    refetchInterval: waitingForTrial && !edits ? TRIAL_POLL_MS : false,
    refetchOnWindowFocus: !edits,
  });
  const draft = query.data;

  const accept = useCallback((next: ExamDraft) => {
    client.setQueryData(officeExamKeys.draft(id), next);
    void client.invalidateQueries({ queryKey: officeExamKeys.list() });
  }, [client, id]);

  const enqueue = useCallback(<T,>(work: () => Promise<T>): Promise<T> => {
    const next = queue.current.then(work, work);
    queue.current = next.catch(() => undefined);
    return next;
  }, []);

  /** Saves what is typed so far. A trial result that arrived meanwhile also moves the version: then the save is simply sent again. */
  const push = useCallback(async (info?: Omit<ExamInfo, "app">) => {
    const sent = latest.current;
    const base = client.getQueryData<ExamDraft>(officeExamKeys.draft(id));
    if (!base || (!sent && !info)) return;
    const { title, course, minutes, passScore } = info ?? base;
    const send = (version: number) => saveOfficeExam(id, { version, title, course, minutes, passScore, projects: (sent ?? base.projects).map(editable) });
    setSaving(true);
    try {
      let saved: ExamDraft;
      try {
        saved = await send(base.version);
      } catch (error) {
        if (!isConflict(error)) throw error;
        const current = await loadOfficeExam(id);
        if (current.contentVersion !== base.contentVersion) {
          setConflict(true);
          throw error;
        }
        saved = await send(current.version);
      }
      accept(saved);
      setSaveFailed(false);
      if (latest.current === sent) {
        latest.current = null;
        setEdits(null);
      }
    } catch (error) {
      setSaveFailed(true);
      throw error;
    } finally {
      setSaving(false);
    }
  }, [accept, client, id]);

  const flush = useCallback(() => enqueue(() => push()), [enqueue, push]);

  useEffect(() => {
    if (!edits || conflict) return;
    const timer = setTimeout(() => void flush().catch(() => undefined), SAVE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [conflict, edits, flush]);

  // Leaving the page keeps the last words typed; closing the tab asks first.
  useEffect(() => () => { if (latest.current) void flush().catch(() => undefined); }, [flush]);
  useEffect(() => {
    if (!edits) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [edits]);

  const projects = useMemo(() => mergeProjects(draft?.projects ?? [], edits), [draft?.projects, edits]);

  const change = useCallback((next: (projects: EditableProject[]) => EditableProject[]) => {
    const server = client.getQueryData<ExamDraft>(officeExamKeys.draft(id));
    const value = next(latest.current ?? (server?.projects ?? []).map(editable));
    latest.current = value;
    setEdits(value);
  }, [client, id]);

  /** A write that answers with the new draft: upload, delete a file, publish. Runs after everything typed is saved. */
  const run = useCallback(async (work: () => Promise<ExamDraft>, failure: string) => {
    try {
      return await enqueue(async () => {
        await push();
        const next = await work();
        accept(next);
        return next;
      });
    } catch (error) {
      toast.error(failure, { description: error instanceof ApiClientError ? error.message : undefined });
      return null;
    }
  }, [accept, enqueue, push]);

  const saveInfo = useCallback((info: Omit<ExamInfo, "app">) => enqueue(() => push(info)), [enqueue, push]);

  const reload = useCallback(async () => {
    latest.current = null;
    setEdits(null);
    setConflict(false);
    setSaveFailed(false);
    await query.refetch();
  }, [query]);

  return { query, draft, projects, change, run, flush, saveInfo, reload, conflict, saveFailed, dirty: edits !== null, saving };
}

export type ExamEditor = ReturnType<typeof useExamEditor>;
