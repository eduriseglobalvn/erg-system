import FileDownloadRoundedIcon from "@mui/icons-material/FileDownloadRounded";
import FileUploadRoundedIcon from "@mui/icons-material/FileUploadRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useMemo, useState } from "react";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField, ErgTextField } from "@/components/erg-mui/erg-form";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { useSchoolStudents } from "@/features/lcms/school-management/hooks/use-school-students";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { SchoolStudentRollActions, awaitsWithdrawalDecision, isAway } from "@/features/lcms/school-management/components/setup/school-student-roll-actions";
import { formatDateVi } from "@/domain/formatters/format-date";
import { SchoolStepSurface } from "@/features/lcms/school-management/components/setup/school-step-surface";
import { useStudentAccountsDownload } from "@/features/lcms/school-management/hooks/use-student-accounts-download";
import { useStudentImportWithAccounts } from "@/features/lcms/school-management/hooks/use-student-import-with-accounts";
import {
  StudentPasswordResetFlow,
  type StudentPasswordResetTarget,
} from "@/features/lms/student-credentials/student-password-reset-flow";
import { StudentImportDialog } from "@/features/lcms/school-management/components/student-import-dialog";
import { schoolTypeMeta, schoolTypeUsesGrades } from "@/features/lcms/school-management/types/school-type-config";
import type { SchoolStudent } from "@/features/lcms/school-management/types/school-management-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const WAITING_FILTER = { status: "withdrawal" } as const;
// Stable fallback so memo deps do not change every render.
const NONE: never[] = [];
const PAGE_SIZE = 50;
const ALL = "all";
type StatusFilter = typeof ALL | "studying" | "withdrawal" | "inactive" | "left";
const STATUS_CHIP: Record<SchoolStudent["status"], { label: string; tone: "success" | "warning" | "neutral" | "info" }> = {
  studying: { label: "Đang học", tone: "success" },
  "at-risk": { label: "Cần hỗ trợ", tone: "warning" },
  inactive: { label: "Tạm ngưng", tone: "neutral" },
  left: { label: "Đã nghỉ học", tone: "neutral" },
  pending: { label: "Chờ duyệt", tone: "info" },
};

export function SchoolStudentsStep() {
  const { refetch, selectedSchool } = useSchoolManagementContext();
  const { credentialsDialog, importStudents } = useStudentImportWithAccounts();
  const { downloadAccounts, exporting } = useStudentAccountsDownload(selectedSchool?.id);
  const [importOpen, setImportOpen] = useState(false);
  const [selectedGrade, setSelectedGrade] = useState<string>(ALL);
  const [selectedClass, setSelectedClass] = useState<string>(ALL);
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>(ALL);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const [resetTarget, setResetTarget] = useState<StudentPasswordResetTarget | null>(null);

  const schoolClasses = selectedSchool?.classes ?? NONE;
  const debouncedSearch = useDebouncedValue(searchQuery);

  // Hooks stay above the `!selectedSchool` guard so they run on every render.
  const sortedClasses = useMemo(
    () => [...schoolClasses].sort((a, b) => a.name.localeCompare(b.name, "vi", { numeric: true })),
    [schoolClasses],
  );
  // Search, grade and class filters run on the server, one page at a time, so a school of any size stays fast.
  const studentPage = useSchoolStudents(selectedSchool?.id, {
    search: debouncedSearch,
    grade: selectedGrade === ALL ? undefined : selectedGrade,
    className: selectedClass === ALL ? undefined : selectedClass,
    status: selectedStatus === ALL ? undefined : selectedStatus,
  }, page, PAGE_SIZE);
  // How many teacher reports wait for a decision, whatever the filters show.
  const waitingCount = useSchoolStudents(selectedSchool?.id, WAITING_FILTER, 0, 1).data?.totalItems ?? 0;
  const students = studentPage.data?.items ?? NONE;
  const total = studentPage.data?.totalItems ?? 0;

  if (!selectedSchool) return null;
  const meta = schoolTypeMeta[selectedSchool.schoolType];
  const learner = meta.learnerLabel.toLowerCase();
  const usesGrades = schoolTypeUsesGrades(selectedSchool.schoolType);
  // Only grades that hold a class are worth filtering by.
  const grades = selectedSchool.grades.filter((grade) => schoolClasses.some((classroom) => classroom.grade === grade));
  const classOptions = selectedGrade === ALL ? sortedClasses : sortedClasses.filter((classroom) => classroom.grade === selectedGrade);
  const classInfo = selectedClass === ALL ? null : schoolClasses.find((classroom) => classroom.name === selectedClass) ?? null;
  const filtered = Boolean(debouncedSearch) || selectedGrade !== ALL || selectedClass !== ALL || selectedStatus !== ALL;
  const canManageStudents = Boolean(selectedSchool.permissions?.canManageClasses);
  const columnCount = usesGrades ? 8 : 7;

  // The roster rows carry the class name only; the reset endpoint needs the class id.
  const classIdOf = (student: { academicClassId?: string | null; className: string }) =>
    student.academicClassId || selectedSchool!.classes.find((c) => c.name === student.className)?.id || "";

  function clearFilters() {
    setSearchQuery("");
    setSelectedGrade(ALL);
    setSelectedClass(ALL);
    setSelectedStatus(ALL);
    setPage(0);
  }

  return (
    <>
      <SchoolStepSurface
        action={
          <>
            {/* The import dialog shows the logins once; this gets the same list again at any time. */}
            <ErgButton
              disabled={!selectedSchool.studentCount}
              leadingIcon={<FileDownloadRoundedIcon />}
              loading={exporting}
              onClick={() => void downloadAccounts()}
              variant="outlined"
            >
              Tải danh sách tài khoản
            </ErgButton>
            <Button
              disabled={!selectedSchool.classes.length}
              onClick={() => setImportOpen(true)}
              startIcon={<FileUploadRoundedIcon />}
              variant="contained"
            >
              Nhập {learner}
            </Button>
          </>
        }
        description={`${selectedSchool.studentCount ?? 0} ${learner} trong ${selectedSchool.classes.length} ${meta.classLabel.toLowerCase()}`}
        title={`Danh sách ${learner}`}
      >
        {!selectedSchool.classes.length ? (
          <Alert severity="warning" sx={{ mb: 2 }}>
            Chưa thể nhập {learner}: hãy mở tab {meta.classLabel} và tạo ít nhất một {meta.classLabel.toLowerCase()}.
          </Alert>
        ) : null}

        {waitingCount > 0 && selectedStatus !== "withdrawal" ? (
          <Alert
            action={<Button color="inherit" onClick={() => { setSelectedStatus("withdrawal"); setPage(0); }} size="small" variant="text">Xem và xử lý</Button>}
            severity="warning"
            sx={{ mb: 1.5 }}
          >
            Giáo viên báo {waitingCount} {learner} nghỉ học, đang chờ xác nhận.
          </Alert>
        ) : null}

        {/* One filter row: search, then grade and class pickers instead of a chip for every class. */}
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5, mb: 1.5 }}>
          <ErgSearchField
            onChange={(event) => { setSearchQuery(event.target.value); setPage(0); }}
            placeholder="Tìm theo tên hoặc mã"
            slotProps={{ htmlInput: { "aria-label": `Tìm ${learner}` } }}
            sx={{ flex: { xs: "1 1 100%", sm: "1 1 240px" }, maxWidth: { sm: 320 } }}
            value={searchQuery}
          />
          {usesGrades ? (
            <ErgTextField
              compact
              onChange={(event) => { setSelectedGrade(event.target.value); setSelectedClass(ALL); setPage(0); }}
              select
              slotProps={{ select: { SelectDisplayProps: { "aria-label": "Lọc theo khối" } } }}
              sx={{ flex: { xs: "1 1 40%", sm: "0 0 150px" } }}
              value={selectedGrade}
            >
              <MenuItem value={ALL}>Tất cả khối</MenuItem>
              {grades.map((grade) => <MenuItem key={grade} value={grade}>Khối {grade}</MenuItem>)}
            </ErgTextField>
          ) : null}
          <ErgTextField
            compact
            onChange={(event) => { setSelectedClass(event.target.value); setPage(0); }}
            select
            slotProps={{ select: { SelectDisplayProps: { "aria-label": `Lọc theo ${meta.classLabel.toLowerCase()}` } } }}
            sx={{ flex: { xs: "1 1 40%", sm: "0 0 180px" } }}
            value={selectedClass}
          >
            <MenuItem value={ALL}>Tất cả {meta.classLabel.toLowerCase()}</MenuItem>
            {classOptions.map((classroom) => <MenuItem key={classroom.id} value={classroom.name}>{classroom.name} ({classroom.studentCount})</MenuItem>)}
          </ErgTextField>
          <ErgTextField
            compact
            onChange={(event) => { setSelectedStatus(event.target.value as StatusFilter); setPage(0); }}
            select
            slotProps={{ select: { SelectDisplayProps: { "aria-label": "Lọc theo trạng thái" } } }}
            sx={{ flex: { xs: "1 1 40%", sm: "0 0 190px" } }}
            value={selectedStatus}
          >
            <MenuItem value={ALL}>Tất cả trạng thái</MenuItem>
            <MenuItem value="studying">Đang học</MenuItem>
            <MenuItem value="withdrawal">Chờ duyệt nghỉ{waitingCount ? ` (${waitingCount})` : ""}</MenuItem>
            <MenuItem value="inactive">Tạm ngưng</MenuItem>
            <MenuItem value="left">Đã nghỉ học</MenuItem>
          </ErgTextField>
          {filtered ? <Button onClick={clearFilters} size="small" variant="text">Xóa lọc</Button> : null}
          <Typography color="text.secondary" sx={{ ml: { sm: "auto" } }} variant="body2">
            {studentPage.data ? `${total} ${learner}` : "Đang tải…"}
            {classInfo?.homeroomTeacher ? ` · GV: ${classInfo.homeroomTeacher}` : ""}
          </Typography>
        </Box>

        <TableContainer
          sx={{
            border: "1px solid",
            borderColor: "divider",
            borderRadius: `${t.radius.sm}px`,
            maxHeight: { xs: 420, md: "calc(100vh - 360px)" },
            minHeight: { md: 240 },
            overflow: "auto",
          }}
        >
          <Table size="small" stickyHeader sx={{ minWidth: 720, "& td, & th": { whiteSpace: "nowrap" }, "& td": { py: 0.5 } }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 56 }}>STT</TableCell>
                <TableCell>Mã</TableCell>
                <TableCell sx={{ width: "32%" }}>Họ và tên</TableCell>
                {usesGrades ? <TableCell>Khối</TableCell> : null}
                <TableCell>{meta.classLabel}</TableCell>
                <TableCell>Liên hệ phụ huynh</TableCell>
                <TableCell>Trạng thái</TableCell>
                <TableCell align="right">Thao tác</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {students.map((student, idx) => (
                <TableRow hover key={student.id} sx={isAway(student) ? { "& td:not(:last-child)": { opacity: 0.55 } } : undefined}>
                  <TableCell sx={{ color: "text.secondary" }}>{page * PAGE_SIZE + idx + 1}</TableCell>
                  <TableCell sx={{ fontFamily: t.font.mono, maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis" }} title={student.code}>
                    {student.code || "—"}
                  </TableCell>
                  <TableCell sx={{ fontWeight: "fontWeightMedium", whiteSpace: "normal !important" }}>{student.fullName}</TableCell>
                  {usesGrades ? <TableCell>{student.grade || "Chưa gán"}</TableCell> : null}
                  <TableCell>{student.className || "Chưa gán"}</TableCell>
                  <TableCell sx={{ color: "text.secondary" }}>{student.guardianPhone || "—"}</TableCell>
                  <TableCell>
                    {awaitsWithdrawalDecision(student) ? (
                      <Tooltip title={`${student.withdrawal?.requestedBy || "Giáo viên"} báo nghỉ ${formatDateVi(student.withdrawal?.requestedAt)}${student.withdrawal?.reason ? `. Lý do: ${student.withdrawal.reason}` : ""}`}>
                        <span><ErgStatusChip label="Chờ duyệt nghỉ" tone="warning" /></span>
                      </Tooltip>
                    ) : (
                      <ErgStatusChip label={STATUS_CHIP[student.status].label} tone={STATUS_CHIP[student.status].tone} />
                    )}
                  </TableCell>
                  <TableCell align="right">
                    <Box sx={{ display: "inline-flex", gap: 0.5 }}>
                      {canManageStudents ? (
                        <SchoolStudentRollActions classId={classIdOf(student)} onChanged={refetch} schoolId={selectedSchool.id} student={student} />
                      ) : null}
                      {isAway(student) ? null : (
                        <Button
                          disabled={!classIdOf(student)}
                          onClick={() => setResetTarget({ classId: classIdOf(student), studentId: student.id, studentName: student.fullName })}
                          size="small"
                          variant="text"
                        >
                          Cấp lại mật khẩu
                        </Button>
                      )}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
              {studentPage.data && !total ? (
                <TableRow>
                  <TableCell colSpan={columnCount} sx={{ color: "text.secondary", py: 5, textAlign: "center" }}>
                    {debouncedSearch
                      ? `Không tìm thấy ${learner} nào khớp với từ khóa.`
                      : selectedStatus === "withdrawal"
                      ? "Không có báo nghỉ nào đang chờ xác nhận."
                      : selectedClass !== ALL
                      ? `Lớp ${selectedClass} chưa có ${learner}.`
                      : `Chưa có dữ liệu ${learner}.`}
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </TableContainer>

        {total > PAGE_SIZE ? (
          <TablePagination
            component="div"
            count={total}
            onPageChange={(_, value) => setPage(value)}
            page={page}
            rowsPerPage={PAGE_SIZE}
            rowsPerPageOptions={[PAGE_SIZE]}
          />
        ) : null}
      </SchoolStepSurface>

      <StudentPasswordResetFlow onClose={() => setResetTarget(null)} portal="lcms" target={resetTarget} />
      {credentialsDialog}
      {importOpen ? (
        <StudentImportDialog
          onClose={() => setImportOpen(false)}
          onImport={async (rows) => { await importStudents(rows); }}
          school={selectedSchool}
        />
      ) : null}
    </>
  );
}
