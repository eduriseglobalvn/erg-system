import { useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import CheckIcon from "@mui/icons-material/Check";
import EventNoteIcon from "@mui/icons-material/EventNote";
import FactCheckIcon from "@mui/icons-material/FactCheck";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ergCardSx, ErgIconTile } from "@/components/erg-mui/erg-card-parts";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import type { ClassLogPeriod } from "../api/class-log-api";
import { classLogQueryKeys } from "../api/class-log-query-keys";
import { classLogText, confirmLabel } from "../domain/class-log-copy";
import { addDays, weekRangeLabel } from "../domain/class-log-week";
import { useConfirmWeek, useTeacherWeek } from "../hooks/use-class-log-queries";
import { useLessonLogEditor } from "../hooks/use-lesson-log-editor";
import { ClassLogFrame, type ClassLogHead } from "./class-log-frame";
import { ClassLogFilters, CurriculumButton, WeekStepper } from "./class-log-toolbar";
import { PanelState } from "./class-log-ui";
import type { CurriculumTarget } from "./curriculum-drawer";
import { LagChip } from "./lag-chip";
import { TeacherWeekTable } from "./teacher-week-table";
import { WeekLockNotice } from "./week-lock-notice";

const SATURDAY_OFFSET = 5;

/** The latest period of each class/subject the teacher teaches this week, so the drawer can switch between them (BUG-114). */
export function curriculumChoicesOf(periods: readonly ClassLogPeriod[]): CurriculumTarget[] {
  const latest = new Map<string, ClassLogPeriod>();
  for (const p of periods) latest.set(`${p.classId}|${p.subjectId ?? ""}`, p);
  return [...latest.values()].flatMap((p) => curriculumTargetOf(p) ?? []).sort((a, b) => a.className.localeCompare(b.className, "vi"));
}

export function curriculumTargetOf(period: ClassLogPeriod | undefined): CurriculumTarget | null {
  if (!period) return null;
  return {
    classId: period.classId, className: period.className, subjectId: period.subjectId ?? null, subjectName: period.subjectName,
    focus: { date: period.date, periodNo: period.periodNo, ppct: period.ppctPeriod, actual: period.actualPeriod },
  };
}

type Props = ClassLogHead & { weekStart: string; onWeek: (weekStart: string) => void; onCurriculum: (target: CurriculumTarget | null) => void };

/** «Sổ theo GV bộ môn»: the caller's own periods of one week, editable. */
export function TeacherWeekPanel({ weekStart, onWeek, onCurriculum, ...head }: Props) {
  const [session, setSession] = useState("");
  const [status, setStatus] = useState("");
  const [asking, setAsking] = useState(false);
  const query = useTeacherWeek(weekStart, session, status);
  const editor = useLessonLogEditor(classLogQueryKeys.teacherWeek(weekStart, session, status), query.data);
  const confirm = useConfirmWeek(weekStart);
  const week = query.data;
  const periods = week?.days.flatMap((d) => d.periods) ?? [];
  const lagging = week?.lagChip ? periods.find((p) => p.classId === week.lagChip?.classId) : undefined;
  const stats = week?.stats;
  const pending = stats?.pending ?? 0;

  return (
    <ClassLogFrame
      {...head}
      filters={
        <>
          <ClassLogFilters onSession={setSession} onStatus={setStatus} session={session} status={status} />
          <CurriculumButton onClick={() => { const first = curriculumTargetOf(lagging ?? periods[0]); onCurriculum(first && { ...first, choices: curriculumChoicesOf(periods) }); }} />
        </>
      }
      lead={stats ? `đã xác nhận ${stats.confirmed} / ${stats.taught} tiết đã dạy` : undefined}
      week={<WeekStepper onStep={(direction) => onWeek(addDays(weekStart, direction * 7))} rangeLabel={weekRangeLabel(weekStart, SATURDAY_OFFSET)} weekNo={week?.weekNo} />}
    >
      <PanelState isError={query.isError} isPending={query.isPending} onRetry={() => void query.refetch()}>
        {week && stats ? (
          <>
            <WeekLockNotice week={week} />
            <Box sx={{ alignItems: "center", bgcolor: pending ? t.color.primarySofter : "background.paper", border: `1px solid ${pending ? t.classLog.absentP.edge : t.color.border}`, borderRadius: `${t.radius.card}px`, display: "flex", flexWrap: "wrap", gap: 1.5, px: 2.5, py: 1.75 }}>
              <ErgIconTile tone={pending ? "info" : "neutral"}><FactCheckIcon /></ErgIconTile>
              <Box sx={{ flex: "1 1 240px" }}>
                <Typography variant="subtitle1">{pending ? `${pending} tiết đã dạy, chờ bạn xác nhận` : "Không có tiết chờ xác nhận"}</Typography>
                <Typography color="text.secondary" sx={t.type.small}>Tên bài tự điền theo khung chương trình, nhận xét tự lưu khi bạn gõ.</Typography>
              </Box>
              {week.lagChip ? <LagChip chip={week.lagChip} /> : null}
              <ErgButton disabled={pending === 0} loading={confirm.isPending} onClick={() => setAsking(true)} startIcon={<CheckIcon />} variant="contained">{confirmLabel(pending)}</ErgButton>
            </Box>
            {periods.length === 0 && !session && !status ? (
              <Box sx={ergCardSx}><ErgEmptyState icon={<EventNoteIcon />} title={classLogText.emptyWeek} /></Box>
            ) : (
              <TeacherWeekTable drafts={editor.drafts} onEdit={editor.edit} week={week} />
            )}
          </>
        ) : null}
      </PanelState>
      {/* Same ask as the phone card: confirming is one click for the whole week (BUG-113). */}
      <ErgConfirmDialog confirmLabel="Xác nhận" description="Mọi tiết đã dạy trong tuần này sẽ được xác nhận cùng lúc." loading={confirm.isPending} onCancel={() => setAsking(false)} onConfirm={() => confirm.mutate(undefined, { onSettled: () => setAsking(false) })} open={asking} title={`Xác nhận ${pending} tiết đã dạy trong tuần?`} />
    </ClassLogFrame>
  );
}
