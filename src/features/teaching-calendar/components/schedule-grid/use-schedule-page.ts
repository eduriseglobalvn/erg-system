import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";

import { teachingCalendarQueryKeys } from "@/features/teaching-calendar/api/teaching-calendar-query-keys";
import { loadTeachingScheduleBatches } from "@/features/teaching-calendar/api/teaching-calendar-batch-api";
import { loadTeachingOverviewGrid, loadTeachingOverviewSchools } from "@/features/teaching-calendar/api/teaching-calendar-overview-api";
import { loadTeachingPeriodTemplates, loadTeachingScheduleDraft, saveTeachingScheduleDraft } from "@/features/teaching-calendar/api/teaching-calendar-schedule-api";
import { loadLcmsTeachingCalendarWorkspace } from "@/features/teaching-calendar/api/teaching-calendar-workspace-query-api";
import { addDaysToDate, weekStartOf, weekdayIndex } from "@/features/teaching-calendar/domain/schedule-copy";
import { cellStates, eventsToRows, latestDraftId, otherLessonsByCell, rowsByCell } from "@/features/teaching-calendar/domain/schedule-grid-model";
import { todayInput } from "@/domain/formatters/format-date";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { adminPath } from "@/platform/workspaces/workspace-paths";
import { useScheduleDraft } from "./use-schedule-draft";

/** Lich lap 10 tuan mac dinh: 09/11 -> 17/01 (69 ngay sau). */
const DEFAULT_SPAN_DAYS = 69;

/** Du lieu va state cua trang xep lich: query, nap dot cu vao luoi, tinh o/ngay le/trang thai mau. */
export function useSchedulePage() {
  const tenantId = getDefaultTenantId();
  const params = new URLSearchParams(useLocation().searchStr);
  const urlBatchId = params.get("batchId") ?? undefined;
  // Khong co ?batchId: chon truong xong thi nap dot DRAFT moi nhat cua truong (chi khi luoi dang trong, khong de len cong dang sua).
  const [autoBatchId, setAutoBatchId] = useState<string>();
  const activeBatchId = urlBatchId ?? autoBatchId;
  const urlSchoolId = params.get("schoolId") ?? "";
  const urlWeek = params.get("week") ?? undefined;
  const draft = useScheduleDraft({ save: saveTeachingScheduleDraft });
  const { getMeta, hydrate, meta } = draft;
  const navigate = useNavigate();
  // Dot da nap (theo ?batchId): doi batchId tren cung trang thi nap lai, khong de autosave ghi de dot cu.
  const hydratedKey = useRef<string | null>(null);
  const batchKey = activeBatchId ?? "";

  const templates = useQuery({ queryFn: ({ signal }) => loadTeachingPeriodTemplates(signal), queryKey: teachingCalendarQueryKeys.periodTemplates(tenantId), staleTime: 5 * 60_000 });
  const weekStart = weekStartOf(meta.applyFrom || urlWeek || todayInput());
  const schools = useQuery({
    queryFn: ({ signal }) => loadTeachingOverviewSchools({ page: 0, size: 200, weekStart }, signal),
    queryKey: teachingCalendarQueryKeys.overview(tenantId, "schools", { page: 0, size: 200, weekStart }),
    staleTime: 60_000,
  });
  const saved = useQuery({
    enabled: Boolean(activeBatchId),
    queryFn: ({ signal }) => loadTeachingScheduleDraft(activeBatchId as string, signal),
    queryKey: teachingCalendarQueryKeys.scheduleDraft(tenantId, activeBatchId ?? ""),
    staleTime: 0,
  });
  const schoolId = meta.schoolId || saved.data?.batch.schoolId || urlSchoolId;
  const workspaceFrom = saved.data?.batch.applyFrom ? weekStartOf(saved.data.batch.applyFrom) : weekStart;
  const workspace = useQuery({
    enabled: Boolean(schoolId) && (!activeBatchId || Boolean(saved.data)),
    queryFn: ({ signal }) => loadLcmsTeachingCalendarWorkspace({ from: workspaceFrom, schoolIds: [schoolId], statuses: ["DRAFT", "PUBLISHED"], tenantId, to: addDaysToDate(workspaceFrom, 7) }, signal),
    queryKey: teachingCalendarQueryKeys.workspace("lcms", "schedule-page", { from: workspaceFrom, schoolIds: [schoolId], statuses: ["DRAFT", "PUBLISHED"], tenantId, to: addDaysToDate(workspaceFrom, 7) }),
    staleTime: 0,
  });
  const batchInput = { page: 0, schoolId: meta.schoolId, size: 20, status: "DRAFT" as const, tenantId };
  const drafts = useQuery({
    enabled: !urlBatchId && Boolean(meta.schoolId) && draft.rows.length === 0,
    queryFn: ({ signal }) => loadTeachingScheduleBatches(batchInput, signal),
    queryKey: teachingCalendarQueryKeys.batches("lcms", batchInput),
    staleTime: 0,
  });
  const latestDraft = latestDraftId(drafts.data?.items);
  if (!urlBatchId && latestDraft && draft.rows.length === 0 && autoBatchId !== latestDraft) setAutoBatchId(latestDraft);
  const holidayWeek = useQuery({
    enabled: Boolean(schoolId),
    queryFn: ({ signal }) => loadTeachingOverviewGrid({ schoolIds: [schoolId], weekStart }, signal),
    queryKey: teachingCalendarQueryKeys.overview(tenantId, "grid", { schoolIds: [schoolId], weekStart }),
    staleTime: 5 * 60_000,
  });

  const template = templates.data?.find((item) => item.id === meta.periodTemplateId) ?? templates.data?.[0];

  // Nap mot lan: dot da luu (version, nhan, xung dot, dong tu su kien) hoac trang moi theo ?schoolId&week.
  useEffect(() => {
    if (hydratedKey.current === batchKey || !template) return;
    if (activeBatchId) {
      if (!saved.data || !workspace.data) return;
      const batch = saved.data.batch;
      const applyFrom = batch.applyFrom ?? weekStart;
      const rows = eventsToRows(workspace.data.events, batch.id);
      const first = workspace.data.events.find((event) => event.batchId === batch.id);
      hydratedKey.current = batchKey;
      hydrate({
        accessChanges: saved.data.accessChanges,
        batchLabel: batch.label,
        conflicts: saved.data.conflicts,
        meta: {
          applyFrom, batchId: batch.id, levelId: first?.levelId ?? undefined,
          periodTemplateId: batch.periodTemplateId ?? template.id,
          repeatUntil: addDaysToDate(applyFrom, (batch.repeatWeeks ?? 10) * 7 - 1),
          schoolId: batch.schoolId, subjectId: first?.subjectId ?? undefined, version: saved.data.version,
        },
        rows,
      });
      return;
    }
    hydratedKey.current = batchKey;
    const applyFrom = weekStartOf(urlWeek ?? todayInput());
    hydrate({ meta: { applyFrom, periodTemplateId: template.id, repeatUntil: addDaysToDate(applyFrom, DEFAULT_SPAN_DAYS), schoolId: urlSchoolId }, rows: [] });
  }, [activeBatchId, batchKey, hydrate, saved.data, template, urlSchoolId, urlWeek, weekStart, workspace.data]);

  const holidays = useMemo(() => new Map((holidayWeek.data?.holidays ?? [])
    .filter((holiday) => weekdayIndex(holiday.date) !== 0)
    .map((holiday) => [weekdayIndex(holiday.date), holiday.name])), [holidayWeek.data]);
  const cells = useMemo(() => rowsByCell(draft.rows), [draft.rows]);
  const taken = useMemo(() => otherLessonsByCell(workspace.data?.events ?? [], meta.batchId, weekStart), [meta.batchId, weekStart, workspace.data]);
  /** Doi truong = roi dot dang mo (dot do thuoc truong cu) va bat dau o truong moi; nhap cua truong moi (neu co) tu nap sau. */
  const changeSchool = (id: string) => {
    const current = getMeta();
    hydratedKey.current = urlBatchId ?? "";
    setAutoBatchId(undefined);
    hydrate({ meta: { applyFrom: current.applyFrom, periodTemplateId: current.periodTemplateId, repeatUntil: current.repeatUntil, schoolId: id }, rows: [] });
    if (urlBatchId) void navigate({ href: `${adminPath("/calendar/schedule")}?schoolId=${encodeURIComponent(id)}&week=${current.applyFrom}`, replace: true });
  };
  const states = useMemo(() => cellStates(draft.conflicts), [draft.conflicts]);
  const catalog = workspace.data?.catalog;
  const school = schools.data?.items.find((item) => item.schoolId === meta.schoolId);

  return {
    batchStatus: (meta.batchId ? saved.data?.batch.status : undefined) ?? ("DRAFT" as const), catalog, cells, changeSchool, draft, holidays, loading: templates.isPending || (Boolean(activeBatchId) && !meta.periodTemplateId && (saved.isPending || workspace.isPending)),
    error: templates.error ?? saved.error ?? null, refetch: () => { void templates.refetch(); void saved.refetch(); },
    school, schools: schools.data?.items ?? [], states, taken, template, templates: templates.data ?? [], weekStart,
  };
}
