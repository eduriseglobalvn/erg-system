import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSearchField, ErgSelect } from "@/components/erg-mui/erg-form";
import type { SchoolStudentFilters } from "@/features/lcms/school-management/api/school-management-api";
import { CountStrip } from "@/features/lcms/school-management/components/count-strip";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolPager, SchoolPanel, Segments } from "@/features/lcms/school-management/components/school-ui";
import { StudentList } from "@/features/lcms/school-management/components/students/school-student-directory/student-list";
import { StudentProfile } from "@/features/lcms/school-management/components/students/school-student-directory/student-profile";
import { useSchoolStudents } from "@/features/lcms/school-management/hooks/use-school-students";
import type { PartnerSchool } from "@/features/lcms/school-management/types/school-management-types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type StudentStatusFilter = "all" | NonNullable<SchoolStudentFilters["status"]>;

const ALL = "all";
const PAGE_SIZE = 15;
const WAITING = { status: "withdrawal" } as const;
const STATUS_OPTIONS: Array<{ label: string; value: StudentStatusFilter }> = [
  { label: "Mọi trạng thái", value: "all" },
  { label: "Đang học", value: "studying" },
  { label: "Cần hỗ trợ", value: "at-risk" },
  { label: "Chưa xếp môn", value: "unplaced" },
  { label: "Chờ duyệt nghỉ", value: "withdrawal" },
  { label: "Chờ PĐT duyệt", value: "pending" },
  { label: "Tạm ngưng", value: "inactive" },
  { label: "Đã nghỉ học", value: "left" },
];

/** The students of one school. Mount it with the school's id as key: another school starts from the whole list. */
export function SchoolStudentDirectory({ initialStatus = "all", school }: { initialStatus?: StudentStatusFilter; school: PartnerSchool }) {
  const { refetch } = useSchoolManagementContext();
  const [classId, setClassId] = useState(ALL);
  const [grade, setGrade] = useState(ALL);
  const [page, setPage] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StudentStatusFilter>(initialStatus);
  const beside = useMediaQuery(useTheme().breakpoints.up("lg"), { noSsr: true });

  const classroom = school.classes.find((item) => item.id === classId);
  const query = useSchoolStudents(school.id, {
    className: classroom?.name,
    grade: classroom?.grade || (grade === ALL ? undefined : grade),
    search: useDebouncedValue(search),
    status: status === "all" ? undefined : status,
  }, page, PAGE_SIZE);
  const waiting = useSchoolStudents(school.id, WAITING, 0, 1).data?.totalItems ?? 0;
  const students = query.data?.items;
  const total = query.data?.totalItems ?? 0;
  // Beside the list there is always someone to look at; over the list only the one that was opened.
  const picked = students?.find((student) => student.id === pickedId) ?? (beside ? students?.[0] : undefined);

  const grades = [...new Set(school.classes.map((item) => item.grade).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
  const classes = school.classes.filter((item) => grade === ALL || item.grade === grade).sort((a, b) => a.name.localeCompare(b.name, "vi", { numeric: true }));
  const filter = (apply: () => void) => { apply(); setPage(0); setPickedId(null); };
  const stats = school.studentStats;
  const profile = picked ? <StudentProfile key={picked.id} onChanged={refetch} onClose={beside ? undefined : () => setPickedId(null)} onShowSuspended={() => filter(() => setStatus("inactive"))} school={school} student={picked} /> : null;

  return (
    <>
      {stats ? (
        <CountStrip
          items={[
            { color: t.monitor.excused, count: stats.total, label: "học sinh", value: "all" },
            { color: t.monitor.best, count: stats.studying, label: "Đang học", value: "studying" },
            { color: t.monitor.weak, count: stats.atRisk, label: "Cần hỗ trợ", value: "at-risk" },
            { color: t.monitor.good, count: Math.max(0, stats.total - stats.assigned), label: "Chưa xếp môn", value: "unplaced" },
            { color: t.monitor.left, count: waiting, label: "Chờ duyệt nghỉ", value: "withdrawal" },
          ]}
          label="Lọc nhanh"
          onChange={(next: StudentStatusFilter) => filter(() => setStatus(next))}
          value={status}
        />
      ) : null}
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.25, "& .MuiOutlinedInput-root": { bgcolor: "background.paper" } }}>
        {grades.length > 1 ? <Segments label="Khối" onChange={(next) => filter(() => { setGrade(next); setClassId(ALL); })} options={[[ALL, "Toàn trường"], ...grades.map((item) => [item, `Khối ${item}`] as const)]} value={grade} /> : null}
        <Box sx={{ display: "flex", flex: { xs: "1 1 100%", md: "0 1 auto" }, flexWrap: "wrap", gap: 1.25, ml: { md: "auto" } }}>
          <ErgSelect fullWidth={false} onChange={(event) => filter(() => setClassId(event.target.value))} options={[{ label: "Mọi lớp", value: ALL }, ...classes.map((item) => ({ label: `${item.name} (${item.studentCount})`, value: item.id }))]} size="small" slotProps={{ htmlInput: { "aria-label": "Lớp" } }} sx={{ flex: { xs: 1, sm: "none" }, minWidth: 118 }} value={classroom ? classId : ALL} />
          <ErgSelect fullWidth={false} onChange={(event) => filter(() => setStatus(event.target.value as StudentStatusFilter))} options={STATUS_OPTIONS} size="small" slotProps={{ htmlInput: { "aria-label": "Trạng thái" } }} sx={{ flex: { xs: 1, sm: "none" }, minWidth: 160 }} value={status} />
          <ErgSearchField onChange={(event) => filter(() => setSearch(event.target.value))} placeholder="Tìm tên, mã, số điện thoại" slotProps={{ htmlInput: { "aria-label": "Tìm học sinh" } }} sx={{ width: { xs: "100%", sm: 250 } }} type="search" value={search} />
        </Box>
      </Box>
      {query.isError ? <Alert action={<ErgButton color="inherit" onClick={() => void query.refetch()} size="small" variant="text">Thử lại</ErgButton>} severity="error">Không tải được danh sách học sinh.</Alert> : null}
      <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 360px" } }}>
        <SchoolPanel label="Danh sách học sinh">
          <StudentList onPick={(student) => setPickedId(student.id)} school={school} selectedId={beside ? picked?.id : undefined} students={query.isError ? [] : students} />
          {query.data && !total ? <Box sx={{ color: "text.secondary", typography: "body2" }}>{search || status !== "all" || classroom || grade !== ALL ? "Không có học sinh nào khớp bộ lọc." : "Chưa có học sinh nào. Bấm «Nhập học sinh» để thêm danh sách."}</Box> : null}
          <SchoolPager page={{ index: page, setIndex: (next) => { setPage(next); setPickedId(null); }, size: PAGE_SIZE, total }} />
        </SchoolPanel>
        {beside && profile ? <SchoolPanel label="Hồ sơ học sinh">{profile}</SchoolPanel> : null}
      </Box>
      {beside ? null : (
        <Drawer anchor="right" onClose={() => setPickedId(null)} open={Boolean(profile)} slotProps={{ paper: { "aria-label": "Hồ sơ học sinh", sx: { p: 2.5, width: { xs: "100%", sm: 420 } } } }}>{profile}</Drawer>
      )}
    </>
  );
}
