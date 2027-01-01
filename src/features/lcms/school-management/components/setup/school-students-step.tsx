import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tooltip from "@mui/material/Tooltip";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField, ErgSelect } from "@/components/erg-mui/erg-form";
import { formatDateVi } from "@/domain/formatters/format-date";
import type { SchoolStudentFilters } from "@/features/lcms/school-management/api/school-management-api";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { panelTableSx, SchoolPager, SchoolPanel, Segments } from "@/features/lcms/school-management/components/school-ui";
import { awaitsWithdrawalDecision, isAway, SchoolStudentRollActions } from "@/features/lcms/school-management/components/setup/school-student-roll-actions";
import { useSchoolActions } from "@/features/lcms/school-management/hooks/use-school-actions";
import { useSchoolStudents } from "@/features/lcms/school-management/hooks/use-school-students";
import type { SchoolStudent } from "@/features/lcms/school-management/types/school-management-types";
import { schoolTypeMeta } from "@/features/lcms/school-management/types/school-type-config";
import { StudentPasswordResetFlow, type StudentPasswordResetTarget } from "@/features/lms/student-credentials/student-password-reset-flow";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

type Status = "all" | NonNullable<SchoolStudentFilters["status"]>;
const WAITING = { status: "withdrawal" } as const;
const PAGE_SIZE = 20;
const ALL = "all";
const STATUS_CHIP: Record<SchoolStudent["status"], { label: string; tone: "info" | "neutral" | "success" | "warning" }> = {
  studying: { label: "Đang học", tone: "success" },
  "at-risk": { label: "Cần hỗ trợ", tone: "warning" },
  inactive: { label: "Tạm ngưng", tone: "neutral" },
  left: { label: "Đã nghỉ học", tone: "neutral" },
  pending: { label: "Chờ duyệt", tone: "info" },
};
const STATUSES: ReadonlyArray<readonly [Status, string]> = [["all", "Tất cả"], ["withdrawal", "Chờ duyệt nghỉ"], ["unplaced", "Chưa xếp môn"], ["inactive", "Tạm ngưng"], ["left", "Đã nghỉ"]];

/** `?status=` of a link into this tab. */
export const studentsStepStatus = (value: string | null): Status => STATUSES.find(([status]) => status === value)?.[0] ?? "all";

/** The students of the school and the office's decisions about them: leave, come back, new password. */
export function SchoolStudentsStep({ initialStatus = "all" }: { initialStatus?: Status }) {
  const { canManageStudents } = useSchoolActions();
  const { refetch, selectedSchool: school } = useSchoolManagementContext();
  const [classId, setClassId] = useState(ALL);
  const [page, setPage] = useState(0);
  const [resetTarget, setResetTarget] = useState<StudentPasswordResetTarget | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<Status>(initialStatus);
  const classroom = school?.classes.find((item) => item.id === classId);
  // The filters run on the server, one page at a time, so a school of any size stays fast.
  const query = useSchoolStudents(school?.id, {
    className: classroom?.name,
    grade: classroom?.grade || undefined,
    search: useDebouncedValue(search),
    status: status === "all" ? undefined : status,
  }, page, PAGE_SIZE);
  const waiting = useSchoolStudents(school?.id, WAITING, 0, 1).data?.totalItems ?? 0;
  if (!school) return null;

  const meta = schoolTypeMeta[school.schoolType];
  const learner = meta.learnerLabel.toLowerCase();
  const students = query.data?.items ?? [];
  const total = query.data?.totalItems ?? 0;
  const classes = [...school.classes].sort((a, b) => a.name.localeCompare(b.name, "vi", { numeric: true }));
  const canManage = Boolean(school.permissions?.canManageClasses);
  // The roster rows can carry the class name only; the reset endpoint needs the class id.
  const classIdOf = (student: SchoolStudent) => student.academicClassId || school.classes.find((item) => item.name === student.className)?.id || "";

  return (
    <SchoolPanel title={query.data ? `${total.toLocaleString("vi-VN")} ${learner}` : meta.learnerLabel}>
      {!school.classes.length ? <Alert severity="warning">Tạo ít nhất một {meta.classLabel.toLowerCase()} trước khi nhập {learner}.</Alert> : null}
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.25, justifyContent: "space-between" }}>
        <Segments label="Trạng thái" onChange={(next) => { setStatus(next); setPage(0); }} options={STATUSES.map(([value, label]) => [value, value === "withdrawal" && waiting ? `${label} ${waiting}` : label] as const)} value={status} />
        <Box sx={{ display: "flex", flex: { xs: "1 1 100%", sm: "0 1 auto" }, gap: 1.25 }}>
          <ErgSelect fullWidth={false} onChange={(event) => { setClassId(event.target.value); setPage(0); }} options={[{ label: "Mọi lớp", value: ALL }, ...classes.map((item) => ({ label: item.name, value: item.id }))]} size="small" slotProps={{ select: { SelectDisplayProps: { "aria-label": "Lớp" } } }} sx={{ minWidth: 112 }} value={classroom ? classId : ALL} />
          <ErgSearchField onChange={(event) => { setSearch(event.target.value); setPage(0); }} placeholder="Tìm tên hoặc mã" slotProps={{ htmlInput: { "aria-label": `Tìm ${learner}` } }} sx={{ flex: 1, minWidth: { sm: 220 } }} type="search" value={search} />
        </Box>
      </Box>

      {query.isError ? <Alert action={<ErgButton color="inherit" onClick={() => void query.refetch()} size="small" variant="text">Thử lại</ErgButton>} severity="error">Không tải được danh sách {learner}.</Alert> : null}
      <TableContainer>
        <Table aria-label={`Danh sách ${learner}`} sx={{ ...panelTableSx, minWidth: 760 }}>
          <TableHead>
            <TableRow><TableCell>{meta.learnerLabel}</TableCell><TableCell>{meta.classLabel}</TableCell><TableCell>Phụ huynh</TableCell><TableCell>Trạng thái</TableCell><TableCell aria-label="Thao tác" /></TableRow>
          </TableHead>
          <TableBody>
            {query.isPending ? Array.from({ length: 8 }, (_, index) => <TableRow key={index}><TableCell colSpan={5}><Skeleton /></TableCell></TableRow>) : null}
            {students.map((student) => (
              <TableRow key={student.id} sx={isAway(student) ? { "& td:not(:last-child)": { color: "text.secondary" } } : undefined}>
                <TableCell>
                  <Box sx={{ fontWeight: "fontWeightMedium" }}>{student.fullName}</Box>
                  <Box sx={{ color: "text.secondary", ...t.type.note }}>{student.code}</Box>
                </TableCell>
                <TableCell>{student.className || "Chưa xếp"}</TableCell>
                <TableCell>{student.guardianPhone || "–"}</TableCell>
                <TableCell>
                  {awaitsWithdrawalDecision(student) ? (
                    <Tooltip title={`${student.withdrawal?.requestedBy || "Giáo viên"} báo nghỉ ${formatDateVi(student.withdrawal?.requestedAt)}${student.withdrawal?.reason ? `. Lý do: ${student.withdrawal.reason}` : ""}`}>
                      <span><ErgStatusChip label="Chờ duyệt nghỉ" tone="warning" /></span>
                    </Tooltip>
                  ) : <ErgStatusChip label={STATUS_CHIP[student.status].label} tone={STATUS_CHIP[student.status].tone} />}
                </TableCell>
                <TableCell align="right" sx={{ py: "4px !important", whiteSpace: "nowrap" }}>
                  <Box sx={{ display: "inline-flex", gap: 0.5 }}>
                    {canManage && canManageStudents ? <SchoolStudentRollActions classId={classIdOf(student)} onChanged={refetch} schoolId={school.id} student={student} /> : null}
                    {isAway(student) || !canManageStudents ? null : (
                      <ErgButton disabled={!classIdOf(student)} onClick={() => setResetTarget({ classId: classIdOf(student), studentId: student.id, studentName: student.fullName })} size="small" variant="text">Cấp lại mật khẩu</ErgButton>
                    )}
                  </Box>
                </TableCell>
              </TableRow>
            ))}
            {query.data && !total ? <TableRow><TableCell colSpan={5} sx={{ color: "text.secondary" }}>{status !== "all" || search || classroom ? `Không có ${learner} nào khớp bộ lọc.` : `Chưa có ${learner}.`}</TableCell></TableRow> : null}
          </TableBody>
        </Table>
      </TableContainer>
      <SchoolPager page={{ index: page, setIndex: setPage, size: PAGE_SIZE, total }} />
      <StudentPasswordResetFlow onClose={() => setResetTarget(null)} portal="lcms" target={resetTarget} />
    </SchoolPanel>
  );
}
