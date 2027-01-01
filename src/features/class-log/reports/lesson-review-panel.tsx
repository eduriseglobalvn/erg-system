import { useState } from "react";
import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { ErgTable } from "@/components/erg-mui/erg-table";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import type { ClassLogPeriod, ClassLogReview, ClassLogWeekKey } from "../api/class-log-api";
import { ClassLogChanges } from "../components/class-log-changes";
import { bodyCellSx, headCellSx, PanelState } from "../components/class-log-ui";
import { approvalEventText, approvalWeekLabel, approvedText, latestApproval } from "../domain/class-log-approval";
import { classLogText } from "../domain/class-log-copy";
import { lessonsOf, owed } from "../domain/class-log-model";
import { AbsenceCell } from "./absence-cell";
import { linkSx } from "./lesson-report-grid";
import { dayHead } from "./lesson-report-model";
import { reviewRows, reviewStats, type ReviewRow } from "./lesson-review-model";
import { useReview, useReviewChanges } from "./lesson-review-query";
import type { PendingDecision } from "./week-decision-dialog";

type Props = {
  weekStart: string;
  /** "" is every school. */
  schoolId: string;
  /** "" is every teacher. */
  teacherId: string;
  /** Holds lms.class_log.approve; without it the log is read only. */
  canApprove: boolean;
  reminding: boolean;
  onRemind?: (teacherId: string) => void;
  onPickTeacher: (teacherId: string) => void;
  onDecide: (pending: PendingDecision) => void;
};

/**
 * «Nội dung sổ»: the week's log as one read-only table. A school shows who teaches each period; every school adds at which
 * school; a teacher shows the school only, with one confirmation line per school on top (Phòng đào tạo confirms a teacher's week school by school).
 */
export function LessonReviewPanel({ weekStart, schoolId, teacherId, onPickTeacher, ...actions }: Props) {
  const query = useReview(weekStart, schoolId, teacherId);
  const { reviews } = query;
  const rows = reviewRows(reviews);
  const { confirmed, pending } = reviewStats(rows);
  return (
    <PanelState isError={query.isError} isPending={query.isPending} onRetry={query.refetch}>
      {rows.length === 0 ? <ErgEmptyState title="Tuần này không có tiết nào theo thời khoá biểu." /> : (
        <Box sx={{ bgcolor: "background.paper", border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.card}px`, flex: "none", overflow: "hidden" }}>
          {teacherId ? reviews.map((review) => <ApprovalBar key={review.approval.schoolId} primary={reviews.length === 1} review={review} weekStart={weekStart} {...actions} />) : (
            <Box sx={barSx}>
              <span>{`${confirmed}/${confirmed + pending} tiết đã ghi sổ`}</span>
              {pending ? <ErgStatusChip dot={false} label={`Còn ${pending} tiết chưa ghi`} tone="warning" /> : null}
              <Box component="span" sx={{ color: t.color.textMuted }}>Bấm tên giáo viên để xem lịch dạy và xác nhận sổ</Box>
            </Box>
          )}
          <ReviewTable key={`${weekStart}|${schoolId}|${teacherId}`} onPickTeacher={onPickTeacher} rows={rows} showSchool={!schoolId || Boolean(teacherId)} showTeacher={!teacherId} />
        </Box>
      )}
    </PanelState>
  );
}

const barSx = { ...t.type.small, alignItems: "center", borderBottom: `1px solid ${t.color.divider}`, display: "flex", flexWrap: "wrap", gap: 1, px: 2, py: 1.25 } as const;
const cellSx = { ...bodyCellSx, py: 1 } as const;
const nowrapSx = { ...cellSx, whiteSpace: "nowrap" } as const;
const strongSx = { ...nowrapSx, fontWeight: t.type.label.fontWeight } as const;

/** Every school in one week is far more rows than a table renders smoothly at once. */
const PAGE_SIZE = 100;

function ReviewTable({ rows: allRows, showSchool, showTeacher, onPickTeacher }: { rows: ReviewRow[]; showSchool: boolean; showTeacher: boolean; onPickTeacher: (teacherId: string) => void }) {
  const [picked, setPage] = useState(0);
  const page = Math.min(picked, Math.ceil(allRows.length / PAGE_SIZE) - 1);
  const rows = allRows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  return (
    <>
      <Box sx={{ overflowX: "auto" }}>
        <ErgTable aria-label="Nội dung sổ đầu bài" sx={{ minWidth: 1080 }}>
          <TableHead>
            <TableRow>{["Ngày", "Tiết", "Lớp", ...(showSchool ? ["Trường"] : []), ...(showTeacher ? ["Giáo viên"] : []), "Môn học", "Bài dạy", "PPCT", "Thực tế", "Vắng / đi trễ", "Nhận xét", "Trạng thái"].map((label) => <TableCell key={label} sx={{ ...headCellSx, whiteSpace: "nowrap" }}>{label}</TableCell>)}</TableRow>
          </TableHead>
          <TableBody>
            {rows.map(({ key, period: p, schoolName, teachers }, i) => (
              <TableRow key={key}>
                <TableCell sx={strongSx}>{p.date === rows[i - 1]?.period.date ? "" : dayHead(p.date)}</TableCell>
                <TableCell sx={cellSx}>{p.periodNo}</TableCell>
                <TableCell sx={strongSx}>{p.className}</TableCell>
                {showSchool ? <TableCell sx={nowrapSx}>{schoolName}</TableCell> : null}
                {showTeacher ? <TableCell sx={nowrapSx}>
                  {teachers.map((teacher) => <ErgButton key={teacher.id} onClick={() => onPickTeacher(teacher.id)} size="small" sx={{ ...linkSx, display: "block" }} variant="text">{teacher.name || "—"}</ErgButton>)}
                </TableCell> : null}
                <TableCell sx={nowrapSx}>{p.subjectName}</TableCell>
                <TableCell sx={{ ...cellSx, minWidth: 180 }}>{p.lessonTitle ?? classLogText.noLesson}</TableCell>
                <TableCell sx={cellSx}>{p.ppctPeriod}</TableCell>
                <TableCell sx={cellSx}>{lessonsOf(p).join(", ")}</TableCell>
                <TableCell sx={{ ...cellSx, minWidth: 170 }}><AbsenceCell absentees={p.absentees} lateStudents={p.lateStudents} /></TableCell>
                <TableCell sx={{ ...cellSx, color: t.color.textSecondary }}>{p.comment || "—"}</TableCell>
                <TableCell sx={cellSx}><LoggedChip period={p} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </ErgTable>
      </Box>
      {allRows.length > PAGE_SIZE ? (
        <TablePagination
          component="div"
          count={allRows.length}
          getItemAriaLabel={(type) => (type === "next" ? "Trang sau" : "Trang trước")}
          labelDisplayedRows={({ from, to, count }) => `${from}–${to} / ${count} tiết`}
          onPageChange={(_, next) => setPage(next)}
          page={page}
          rowsPerPage={PAGE_SIZE}
          rowsPerPageOptions={[]}
        />
      ) : null}
    </>
  );
}

/** «Đã ghi», not «Đã xác nhận»: on this page that word belongs to Phòng đào tạo. */
function LoggedChip({ period }: { period: ClassLogPeriod }) {
  if (period.status === "CONFIRMED") return <ErgStatusChip dot={false} label={period.late ? "Đã ghi · muộn" : "Đã ghi"} tone="success" />;
  if (owed(period)) return <ErgStatusChip dot={false} label="Chưa ghi" tone="warning" />;
  return <ErgStatusChip dot={false} label={period.happened ? classLogText.backfilled : classLogText.notTaught} tone="neutral" />;
}

function ApprovalBar({ review, primary, weekStart, canApprove, reminding, onRemind, onDecide }: { review: ClassLogReview; /** The page's one contained button; with several schools none stands out. */ primary: boolean } & Pick<Props, "weekStart" | "canApprove" | "reminding" | "onRemind" | "onDecide">) {
  const [logOpen, setLogOpen] = useState(false);
  const { approval, stats, upcoming } = review;
  const key: ClassLogWeekKey = { weekStart, schoolId: approval.schoolId, teacherId: review.teacherId };
  const week = approvalWeekLabel(weekStart, review.periods.map((p) => p.date).sort().at(-1));
  const approved = approval.locked ? latestApproval(approval) : undefined;
  const blocked = [stats.pending ? `${stats.pending} tiết chưa ghi` : "", upcoming ? `${upcoming} tiết chưa dạy` : ""].filter(Boolean).join(", ");
  const ask = (decision: PendingDecision["decision"]) => onDecide({ decision, key, about: `${review.teacherName} · ${approval.schoolName} · tuần ${week}` });
  return (
    <Box aria-label={`Sổ tại ${approval.schoolName}`} component="section">
      <Box sx={barSx}>
        <Box component="strong" sx={{ fontWeight: t.type.label.fontWeight }}>{approval.schoolName}</Box>
        <Box component="span" sx={{ color: t.color.textMuted, flex: 1, whiteSpace: "nowrap" }}>{`${stats.confirmed}/${stats.taught} tiết đã ghi`}</Box>
        {approval.locked ? <ErgStatusChip dot={false} label="Đã xác nhận · đã khoá" tone="success" /> : blocked ? <ErgStatusChip dot={false} label={`Còn ${blocked}`} tone="warning" /> : null}
        <ErgButton onClick={() => setLogOpen(true)} size="small" variant="text">Nhật ký</ErgButton>
        {stats.pending > 0 && onRemind ? <ErgButton disabled={reminding} onClick={() => onRemind(review.teacherId)} size="small" variant="outlined">Nhắc giáo viên</ErgButton> : null}
        {!canApprove ? null : approval.locked ? <ErgButton onClick={() => ask("reopen")} size="small" variant="outlined">Mở lại sổ</ErgButton>
          : blocked ? null : <ErgButton onClick={() => ask("approve")} size="small" variant={primary ? "contained" : "outlined"}>Xác nhận sổ</ErgButton>}
      </Box>
      {approved ? <Box sx={{ ...t.type.small, bgcolor: t.classLog.present.bg, color: t.classLog.present.color, px: 2, py: 1 }}>{approvedText(approved, { teacherName: review.teacherName, schoolName: approval.schoolName, week })}</Box> : null}
      {logOpen ? <ReviewLog onClose={() => setLogOpen(false)} review={review} week={week} weekKey={key} /> : null}
    </Box>
  );
}

/** Every confirmation, request and reopening of the week, then every edit with its old and new value. */
function ReviewLog({ review, week, weekKey, onClose }: { review: ClassLogReview; week: string; weekKey: ClassLogWeekKey; onClose: () => void }) {
  const query = useReviewChanges(weekKey);
  return (
    <ErgDialog actions={<ErgButton onClick={onClose} variant="text">Đóng</ErgButton>} maxWidth="md" onClose={onClose} open title={`Nhật ký sổ · ${review.teacherName} · tuần ${week}`}>
      {review.approval.events.length ? (
        <Box component="ul" sx={{ ...t.type.small, m: 0, mb: 2, pl: 2.5 }}>{review.approval.events.map((e) => <li key={e.id}>{approvalEventText(e)}</li>)}</Box>
      ) : null}
      <PanelState isError={query.isError} isPending={query.isPending} onRetry={() => void query.refetch()}>
        {query.data?.length ? <ClassLogChanges changes={query.data} /> : <Box sx={{ ...t.type.small, color: t.color.textMuted }}>Tuần này chưa có chỉnh sửa nào trong sổ.</Box>}
      </PanelState>
    </ErgDialog>
  );
}
