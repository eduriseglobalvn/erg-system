import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Skeleton from "@mui/material/Skeleton";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { ErgSearchField, ErgSelect } from "@/components/erg-mui/erg-form";
import type { SchoolStudentFilters } from "@/features/lcms/school-management/api/school-management-api";
import { type ClassScope, SchoolClassScope, WHOLE_SCHOOL } from "@/features/lcms/school-management/components/school-class-scope";
import { fromSmSx, phoneLineSx, schoolListTableSx, SchoolStatusText } from "@/features/lcms/school-management/components/school-list-parts";
import { PendingStudentActions } from "@/features/lcms/school-management/components/students/school-student-directory/pending-student-actions";
import { studentStatusMeta } from "@/features/lcms/school-management/components/students/school-student-directory/student-directory-utils";
import { StudentProfileDrawer } from "@/features/lcms/school-management/components/students/school-student-directory/student-profile-drawer";
import { useSchoolStudents } from "@/features/lcms/school-management/hooks/use-school-students";
import type { PartnerSchool, SchoolStudent } from "@/features/lcms/school-management/types/school-management-types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type StudentStatusFilter = "all" | NonNullable<SchoolStudentFilters["status"]>;

const STATUS_OPTIONS: Array<{ label: string; value: StudentStatusFilter }> = [
  { label: "Mọi trạng thái", value: "all" },
  { label: "Đang học", value: "studying" },
  { label: "Cần hỗ trợ", value: "at-risk" },
  { label: "Tạm ngưng", value: "inactive" },
  { label: "Đã nghỉ học", value: "left" },
  { label: "Chờ PĐT duyệt", value: "pending" },
  { label: "Chưa xếp môn", value: "unplaced" },
];
const COLUMNS = 6;

/** The students of one school. Mount it with the school's id as key: another school starts from the whole list. */
export function SchoolStudentDirectoryWorkspace({ initialStatus = "all", school }: { initialStatus?: StudentStatusFilter; school: PartnerSchool }) {
  const [scope, setScope] = useState<ClassScope>(WHOLE_SCHOOL);
  const [status, setStatus] = useState<StudentStatusFilter>(initialStatus);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [selectedStudent, setSelectedStudent] = useState<SchoolStudent | null>(null);

  const { data, isError, refetch } = useSchoolStudents(school.id, {
    search: useDebouncedValue(search),
    grade: scope.grade || undefined,
    className: scope.className || undefined,
    status: status === "all" ? undefined : status,
  }, page, pageSize);

  const total = data?.totalItems ?? 0;
  const subjectNames = new Map(school.subjects.map((subject) => [subject.id, subject.name]));
  const teacher = scope.className ? school.classes.find((item) => item.name === scope.className && item.grade === scope.grade)?.homeroomTeacher || "chưa phân công" : "";

  function filterBy(next: StudentStatusFilter) { setStatus(next); setPage(0); }

  return (
    <>
      <SchoolClassScope onChange={(next) => { setScope(next); setPage(0); }} school={school} value={scope} />

      <Box sx={{ alignItems: "center", columnGap: 2, display: "flex", flexWrap: "wrap", justifyContent: "space-between", mb: 1, rowGap: 1 }}>
        <Typography color="text.secondary" component="div" variant="body2">
          {data ? (
            <>
              <Box component="b" sx={{ color: "text.primary", fontWeight: "fontWeightMedium" }}>{total.toLocaleString("vi-VN")}</Box> học sinh
              {teacher ? <>, giáo viên phụ trách: {teacher}</> : null}
              {/* The counts describe the filtered list, so they are offered as filters only while no status is chosen. */}
              {status === "all" ? (
                <>
                  <CountLink count={data.stats.studying < total ? data.stats.studying : 0} label="đang học" onClick={() => filterBy("studying")} />
                  <CountLink count={data.stats.atRisk} label="cần hỗ trợ" onClick={() => filterBy("at-risk")} />
                  <CountLink count={total - data.stats.assigned} label="chưa xếp môn" onClick={() => filterBy("unplaced")} />
                </>
              ) : null}
            </>
          ) : isError ? null : <Skeleton width={160} />}
        </Typography>
        <Box sx={{ display: "flex", gap: 1, width: { xs: "100%", sm: "auto" } }}>
          <ErgSearchField
            onChange={(event) => { setSearch(event.target.value); setPage(0); }}
            placeholder="Tìm tên, mã, số điện thoại"
            slotProps={{ htmlInput: { "aria-label": "Tìm học sinh" } }}
            sx={{ flex: 1, minWidth: { sm: 260 } }}
            type="search"
            value={search}
          />
          <ErgSelect
            onChange={(event) => filterBy(event.target.value as StudentStatusFilter)}
            options={STATUS_OPTIONS}
            size="small"
            slotProps={{ select: { SelectDisplayProps: { "aria-label": "Trạng thái" } } }}
            sx={{ width: { xs: 148, sm: 168 } }}
            value={status}
          />
        </Box>
      </Box>

      {isError ? (
        <Alert action={<Button color="inherit" onClick={() => void refetch()} size="small" variant="text">Thử lại</Button>} severity="error" sx={{ my: 1 }}>Không tải được danh sách học sinh.</Alert>
      ) : null}

      <Table aria-label="Danh sách học sinh" sx={schoolListTableSx}>
        <TableHead>
          <TableRow>
            <TableCell>Học sinh</TableCell>
            <TableCell sx={fromSmSx}>Mã</TableCell>
            <TableCell sx={fromSmSx}>Lớp</TableCell>
            <TableCell sx={fromSmSx}>Môn đang học</TableCell>
            <TableCell sx={fromSmSx}>Điện thoại phụ huynh</TableCell>
            <TableCell>Trạng thái</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {!data && !isError ? Array.from({ length: 8 }, (_, index) => (
            <TableRow key={index}><TableCell colSpan={COLUMNS}><Skeleton /></TableCell></TableRow>
          )) : null}
          {(data?.items ?? []).map((student) => {
            const meta = studentStatusMeta[student.status];
            const away = student.status === "inactive" || student.status === "left";
            const className = student.className || "Chưa xếp lớp";
            const subjects = student.subjectIds.map((id) => subjectNames.get(id)).filter(Boolean).join(", ") || (student.subjectIds.length ? `${student.subjectIds.length} môn` : "");
            return (
              <TableRow hover key={student.id} onClick={() => setSelectedStudent(student)} sx={{ cursor: "pointer", ...(away ? { "& > td": { color: "text.secondary" } } : {}) }}>
                <TableCell>
                  <ButtonBase aria-label={`Mở hồ sơ ${student.fullName}`} sx={{ borderRadius: 1, textAlign: "left", typography: "body2", fontWeight: away ? "fontWeightRegular" : "fontWeightMedium", "&:focus-visible": { boxShadow: t.shadow.focus } }}>{student.fullName}</ButtonBase>
                  <Box sx={phoneLineSx}>{[className, student.guardianPhone || student.code].filter(Boolean).join(" · ")}</Box>
                  {subjects ? null : <Box sx={{ ...phoneLineSx, color: "warning.dark" }}>Chưa xếp môn</Box>}
                </TableCell>
                <TableCell sx={{ ...fromSmSx, color: "text.secondary", maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={student.code}>{student.code}</TableCell>
                <TableCell sx={fromSmSx}>{className}</TableCell>
                <TableCell sx={{ ...fromSmSx, ...(subjects ? {} : { "&&": { color: "warning.dark" } }) }}>{subjects || "Chưa xếp môn"}</TableCell>
                <TableCell sx={fromSmSx}>{student.guardianPhone || <Box component="span" sx={{ color: "text.secondary" }}>–</Box>}</TableCell>
                <TableCell>
                  <SchoolStatusText tone={meta.tone}>{meta.label}</SchoolStatusText>
                  {student.status === "pending" ? <PendingStudentActions schoolId={school.id} studentId={student.id} /> : null}
                </TableCell>
              </TableRow>
            );
          })}
          {data && !total ? (
            <TableRow><TableCell colSpan={COLUMNS} sx={{ color: "text.secondary" }}>
              {search || status !== "all" ? "Không có học sinh nào khớp bộ lọc." : "Chưa có học sinh nào ở đây. Bấm «Nhập học sinh» để thêm danh sách."}
            </TableCell></TableRow>
          ) : null}
        </TableBody>
      </Table>
      {total > 25 ? (
        <TablePagination
          component="div"
          count={total}
          labelDisplayedRows={({ count, from, to }) => `${from}–${to} trong ${count.toLocaleString("vi-VN")}`}
          labelRowsPerPage="Số dòng"
          onPageChange={(_, value) => setPage(value)}
          onRowsPerPageChange={(event) => { setPageSize(Number(event.target.value)); setPage(0); }}
          page={page}
          rowsPerPage={pageSize}
          rowsPerPageOptions={[25, 50, 100]}
        />
      ) : null}

      <StudentProfileDrawer school={school} student={selectedStudent} onClose={() => setSelectedStudent(null)} onShowSuspended={() => filterBy("inactive")} />
    </>
  );
}

/** " · 6 cần hỗ trợ", pressable to show just those students; nothing when there are none. */
function CountLink({ count, label, onClick }: { count: number; label: string; onClick: () => void }) {
  if (count <= 0) return null;
  return (
    <> · <ButtonBase onClick={onClick} sx={{ borderRadius: 0.5, color: "text.primary", font: "inherit", textDecoration: "underline", textDecorationColor: t.color.borderStrong, textUnderlineOffset: 3, verticalAlign: "baseline", "&:hover": { color: "primary.main" }, "&:focus-visible": { boxShadow: t.shadow.focus } }}>{count.toLocaleString("vi-VN")} {label}</ButtonBase></>
  );
}
