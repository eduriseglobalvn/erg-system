import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import { useNavigate } from "@tanstack/react-router";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";
import { evaluatePermission } from "@/platform/auth/permissions/permission-evaluator";
import { useTimekeepingSchools } from "@/features/timekeeping/api/timekeeping-admin-query";
import { adminPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { PanelState } from "../components/class-log-ui";
import { WeekStepper } from "../components/class-log-toolbar";
import { approvalWeekLabel } from "../domain/class-log-approval";
import { addDays, currentWeekStart, weekRangeLabel } from "../domain/class-log-week";
import { exportLessonReportExcel } from "./lesson-report-excel";
import { LessonReportDetailPanel } from "./lesson-report-detail-panel";
import { LessonReportGrid, type CellPick } from "./lesson-report-grid";
import { LessonReportKpis } from "./lesson-report-kpis";
import type { LessonReportRow } from "./lesson-report-api";
import { remindLabel, remindTargets, reportText, summarize } from "./lesson-report-model";
import { useLessonReportMatrix, useRemindTeachers } from "./lesson-report-query";
import { LessonReviewPanel } from "./lesson-review-panel";
import { useReopenRequests } from "./lesson-review-query";
import { WeekDecisionDialog, type PendingDecision } from "./week-decision-dialog";

/** «Sổ đầu bài» of the admin (6.11): «Nội dung sổ» reads and confirms the log of a school or a teacher; «Theo dõi» is the teacher × day matrix. */
export function LessonReportMatrixPage() {
  const navigate = useNavigate();
  const [weekStart, setWeekStart] = useState(currentWeekStart);
  const [pickedSchool, setPickedSchool] = useState<string | null>(null);
  const [teacherId, setTeacherId] = useState("");
  const [lastSchool, setLastSchool] = useState<string | null>(null);
  const [view, setView] = useState<"content" | "matrix">("content");
  const [picked, setPicked] = useState<CellPick | null>(null);
  const [deciding, setDeciding] = useState<PendingDecision | null>(null);
  const schools = useTimekeepingSchools().data ?? [];
  const query = useLessonReportMatrix(weekStart);
  const remind = useRemindTeachers();
  const { session } = useAuthSession("lcms");
  const canApprove = evaluatePermission({ permission: "lms.class_log.approve", grantedPermissions: session?.permissions, deniedPermissions: session?.deniedPermissions });
  const requests = useReopenRequests().data ?? [];
  // Until a school is picked the page opens on the first one; "" is «Tất cả trường».
  const schoolId = pickedSchool ?? schools[0]?.id ?? "";
  const matrix = query.data;
  const teachers = matrix?.teachers ?? [];
  const teacherName = teachers.find((r) => r.teacherId === teacherId)?.teacherName;
  const rows = useMemo(() => (matrix?.rows ?? []).filter((r) => (!schoolId || r.schoolId === schoolId) && (!teacherId || r.teacherId === teacherId)), [matrix, schoolId, teacherId]);
  const sum = useMemo(() => summarize(rows), [rows]);
  const targets = remindTargets(rows);
  const row = rows.find((r) => r.teacherId === picked?.teacherId && r.schoolId === picked.schoolId);
  const openTimesheet = (r: LessonReportRow, date: string) =>
    void navigate({ href: adminPath(`/employees/teaching-hours?sheet=${date.slice(0, 7)}&year=${date.slice(0, 4)}&teacherId=${r.teacherId}&month=${date.slice(0, 7)}`) });
  const pickSchool = (id: string) => { setPickedSchool(id); setPicked(null); };
  /** A teacher is read at every school they teach; clearing the teacher goes back to the school read before. */
  const pickTeacher = (id: string) => {
    if (id && !teacherId) setLastSchool(pickedSchool);
    pickSchool("");
    if (!id) setPickedSchool(lastSchool);
    setTeacherId(id);
  };
  const openTeacher = (id: string) => { pickTeacher(id); setView("content"); };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.75, px: { xs: 2, md: 1 }, py: 1 }}>
      <Box sx={{ alignItems: "flex-start", display: "flex", flexWrap: "wrap", gap: 1.5 }}>
        <Box sx={{ display: "flex", flex: "1 1 260px", flexDirection: "column", gap: 0.5 }}>
          <Box component="span" sx={{ ...t.type.note, color: t.color.textMuted }}>Đào tạo › Sổ đầu bài</Box>
          <Box component="h1" sx={{ color: "text.primary", m: 0, typography: "h1" }}>{`Sổ đầu bài · ${teacherName ?? schools.find((s) => s.id === schoolId)?.name ?? "Tất cả trường"}`}</Box>
        </Box>
        <ErgButton disabled={targets.length === 0} loading={remind.isPending} onClick={() => remind.mutate(targets)} variant="outlined">{remindLabel(targets.length)}</ErgButton>
        <ErgButton disabled={!matrix || rows.length === 0} onClick={() => matrix && void exportLessonReportExcel(matrix, rows)} variant="outlined">Xuất Excel</ErgButton>
      </Box>
      {requests.map((r) => {
        const week = approvalWeekLabel(r.weekStart);
        const ask = (decision: PendingDecision["decision"]) => setDeciding({ decision, key: { weekStart: r.weekStart, schoolId: r.schoolId, teacherId: r.teacherId }, about: `${r.teacherName} · ${r.schoolName} · tuần ${week}` });
        return (
          <Box key={`${r.teacherId}|${r.schoolId}|${r.weekStart}`} role="status" sx={{ ...t.type.small, alignItems: "center", bgcolor: t.classLog.late.bg, borderRadius: `${t.radius.control}px`, color: t.classLog.late.color, display: "flex", flexWrap: "wrap", gap: 1, px: 2, py: 1 }}>
            <Box sx={{ flex: "1 1 240px" }}>{`${r.teacherName} (${r.schoolName}) xin sửa sổ đã khoá, tuần ${week}: ${r.reason ?? ""}`}</Box>
            <ErgButton onClick={() => { setWeekStart(r.weekStart); openTeacher(r.teacherId); }} size="small" variant="outlined">Xem sổ</ErgButton>
            {canApprove ? (
              <>
                <ErgButton onClick={() => ask("decline")} size="small" variant="outlined">Từ chối</ErgButton>
                <ErgButton onClick={() => ask("reopen")} size="small" variant="outlined">Mở lại sổ</ErgButton>
              </>
            ) : null}
          </Box>
        );
      })}
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
        <Filter label="Trường" onChange={pickSchool} options={[{ label: "Tất cả trường", value: "" }, ...schools.map((s) => ({ label: s.name, value: s.id }))]} value={schoolId} />
        <Filter label="Giáo viên" onChange={pickTeacher} options={[{ label: "Tất cả giáo viên", value: "" }, ...teachers.map((r) => ({ label: r.teacherName, value: r.teacherId }))]} value={teacherName === undefined ? "" : teacherId} />
        <WeekStepper onStep={(d) => { setWeekStart(addDays(weekStart, d * 7)); setPicked(null); }} rangeLabel={weekRangeLabel(weekStart, 6)} />
        <Box sx={{ display: "flex", gap: 0.5, ml: { md: "auto" } }}>
          <ErgButton aria-pressed={view === "content"} onClick={() => setView("content")} variant={view === "content" ? "outlined" : "text"}>Nội dung sổ</ErgButton>
          <ErgButton aria-pressed={view === "matrix"} onClick={() => setView("matrix")} variant={view === "matrix" ? "outlined" : "text"}>Theo dõi</ErgButton>
        </Box>
      </Box>
      {view === "content" ? (
        <LessonReviewPanel canApprove={canApprove} onDecide={setDeciding} onPickTeacher={openTeacher} onRemind={(id) => remind.mutate([id])} reminding={remind.isPending} schoolId={schoolId} teacherId={teacherId} weekStart={weekStart} />
      ) : (
        <PanelState isError={query.isError} isPending={query.isPending} onRetry={() => void query.refetch()}>
          {matrix ? (
            <>
              <LessonReportKpis sum={sum} />
              {rows.length === 0 ? (
                <ErgEmptyState title={reportText.empty} />
              ) : (
                <Box sx={{ alignItems: "flex-start", display: "flex", flexDirection: { xs: "column", lg: "row" }, gap: 1.75 }}>
                  <LessonReportGrid matrix={matrix} onOpenTeacher={openTeacher} onPick={setPicked} picked={picked} rows={rows} />
                  <LessonReportDetailPanel date={picked?.date} now={new Date()} onOpenTimesheet={openTimesheet} onRemind={(id) => remind.mutate([id])} reminding={remind.isPending} row={row} />
                </Box>
              )}
            </>
          ) : null}
        </PanelState>
      )}
      {deciding ? <WeekDecisionDialog onClose={() => setDeciding(null)} pending={deciding} /> : null}
    </Box>
  );
}

function Filter({ label, options, value, onChange }: { label: string; options: { label: string; value: string }[]; value: string; onChange: (value: string) => void }) {
  return (
    <ErgSelect
      onChange={(e) => onChange(e.target.value)}
      options={options}
      size="small"
      slotProps={{ htmlInput: { "aria-label": label }, select: { displayEmpty: true } }}
      sx={{ "& .MuiOutlinedInput-root": { fontSize: t.type.small.fontSize, minHeight: t.size.controlMd }, width: { xs: "100%", sm: 230 } }}
      value={value}
    />
  );
}
