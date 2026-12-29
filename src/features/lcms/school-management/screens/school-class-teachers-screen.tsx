import AddRoundedIcon from "@mui/icons-material/AddRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import visuallyHidden from "@mui/utils/visuallyHidden";
import { useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgSearchField, ErgTextField } from "@/components/erg-mui/erg-form";
import type { SchoolClassTeachers } from "@/features/lcms/school-management/api/school-management-api";
import { fromSmSx, phoneLineSx, schoolListTableSx, SchoolRowMenu } from "@/features/lcms/school-management/components/school-list-parts";
import { SchoolPageShell } from "@/features/lcms/school-management/components/school-page-shell";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolClassTeachersDialog } from "@/features/lcms/school-management/components/setup/school-class-teachers-dialog";
import { useSchoolClassTeachers } from "@/features/lcms/school-management/hooks/use-school-class-teachers";

type TeacherSchool = SchoolClassTeachers["teacherSchools"][number];

/** Every teacher in charge of classes, one row per school: change their classes, take them off a school, or give them another school. */
export default function SchoolClassTeachersScreen() {
  const { schools, selectSchool, selectedSchool } = useSchoolManagementContext();
  // The teacher → schools list is tenant-wide; it is read through whichever school is selected.
  const { clear, query } = useSchoolClassTeachers(selectedSchool?.id, true);
  const [editing, setEditing] = useState<{ teacherId?: string } | null>(null);
  const [removing, setRemoving] = useState<TeacherSchool | null>(null);
  const [search, setSearch] = useState("");
  // "?schoolId=…" (trang chủ "lớp chưa phân công giáo viên") opens the list already narrowed to that school.
  const linkedSchoolId = useLocation({ select: (location) => new URLSearchParams(location.searchStr).get("schoolId") ?? "" });
  const [schoolFilter, setSchoolFilter] = useState(linkedSchoolId);
  const names = new Map((query.data?.candidates ?? []).map((candidate) => [candidate.id, candidate.fullName]));
  const nameOf = (teacherId: string) => names.get(teacherId) ?? "Giáo viên không còn hoạt động";
  const allRows = query.data?.teacherSchools ?? [];
  // The filtered school stays in the list even with no teacher yet, which is exactly when the link above is followed.
  const rowSchools = [...new Map([...schools.filter((school) => school.id === schoolFilter).map((school) => [school.id, school.name] as const), ...allRows.map((row) => [row.schoolId, row.schoolName] as const)]).entries()].sort((a, b) => a[1].localeCompare(b[1], "vi"));
  // Assignments are read through the selected school, so the gap list shows only while the filter is on that school.
  const withoutTeacher = selectedSchool && selectedSchool.id === schoolFilter && query.data
    ? selectedSchool.classes.filter((classroom) => !query.data.assignments.some((item) => item.classId === classroom.id)).map((classroom) => classroom.name).sort((a, b) => a.localeCompare(b, "vi", { numeric: true }))
    : [];
  const needle = search.trim().toLocaleLowerCase("vi-VN");
  const rows = allRows.filter((row) => (!schoolFilter || row.schoolId === schoolFilter) && (!needle || nameOf(row.teacherUserId).toLocaleLowerCase("vi-VN").includes(needle))).sort((a, b) => nameOf(a.teacherUserId).localeCompare(nameOf(b.teacherUserId), "vi") || a.schoolName.localeCompare(b.schoolName, "vi"));

  function edit(schoolId: string | undefined, teacherId?: string) {
    if (schoolId) selectSchool(schoolId);
    setEditing({ teacherId });
  }

  async function remove() {
    if (!removing) return;
    try {
      await clear.mutateAsync({ schoolId: removing.schoolId, teacherUserId: removing.teacherUserId });
    } catch {
      return; // the global mutation toast reports it; the confirm stays open
    }
    toast.success(`Đã gỡ ${nameOf(removing.teacherUserId)} khỏi ${removing.schoolName}`);
    setRemoving(null);
  }

  // One block per teacher: their name stands once beside all of their schools.
  const teachers = [...new Set(rows.map((row) => row.teacherUserId))].map((id) => ({ id, rows: rows.filter((row) => row.teacherUserId === id) }));

  return (
    <SchoolPageShell
      action={<ErgButton disabled={!selectedSchool} onClick={() => edit(undefined)} startIcon={<AddRoundedIcon />} variant="contained">Gán giáo viên</ErgButton>}
      section="/schools/class-teachers"
      summary={query.data ? `${teachers.length} giáo viên phụ trách lớp ở ${new Set(rows.map((row) => row.schoolId)).size} trường.` : undefined}
      title="Giáo viên phụ trách"
      unscoped
    >
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 1 }}>
        <ErgSearchField onChange={(event) => setSearch(event.target.value)} placeholder="Tìm giáo viên" slotProps={{ htmlInput: { "aria-label": "Tìm giáo viên" } }} sx={{ width: { xs: "100%", sm: 260 } }} value={search} />
        <ErgTextField
          onChange={(event) => { setSchoolFilter(event.target.value); if (event.target.value) selectSchool(event.target.value); }}
          select
          size="small"
          slotProps={{ select: { displayEmpty: true, SelectDisplayProps: { "aria-label": "Trường" } } }}
          sx={{ width: { xs: "100%", sm: 260 } }}
          value={schoolFilter}
        >
          <MenuItem value="">Tất cả trường</MenuItem>
          {rowSchools.map(([id, name]) => <MenuItem key={id} value={id}>{name}</MenuItem>)}
        </ErgTextField>
      </Box>
      {withoutTeacher.length ? (
        <Alert severity="warning" sx={{ my: 1.5 }}>
          {withoutTeacher.length} lớp của {selectedSchool?.name} chưa có giáo viên phụ trách: {withoutTeacher.join(", ")}. Bấm «Gán giáo viên» để phân công.
        </Alert>
      ) : null}
      {query.isError ? (
        <Alert action={<Button color="inherit" onClick={() => void query.refetch()} size="small" variant="text">Thử lại</Button>} severity="error" sx={{ my: 1.5 }}>Không tải được danh sách giáo viên phụ trách.</Alert>
      ) : null}
      <Table aria-label="Giáo viên phụ trách" sx={schoolListTableSx}>
        <TableHead>
          <TableRow>
            <TableCell sx={{ width: { sm: "26%" } }}>Giáo viên</TableCell>
            <TableCell sx={fromSmSx}>Trường</TableCell>
            <TableCell sx={fromSmSx}>Lớp phụ trách</TableCell>
            <TableCell aria-label="Thao tác" />
          </TableRow>
        </TableHead>
        <TableBody>
          {query.isPending ? Array.from({ length: 6 }, (_, index) => (
            <TableRow key={index}><TableCell colSpan={4}><Skeleton /></TableCell></TableRow>
          )) : teachers.flatMap((teacher) => teacher.rows.map((row, index) => {
            const last = index === teacher.rows.length - 1;
            const name = nameOf(teacher.id);
            return (
              <TableRow key={`${row.teacherUserId}-${row.schoolId}`} sx={last ? undefined : { "& > td": { borderBottomStyle: "none" } }}>
                <TableCell>
                  {/* Repeated names stay readable to screen readers and to the row's own actions. */}
                  <Box component="span" sx={index ? visuallyHidden : { fontWeight: "fontWeightMedium" }}>{name}</Box>
                  <Box sx={phoneLineSx}>{row.schoolName}: {row.classNames.join(", ")}</Box>
                </TableCell>
                <TableCell sx={fromSmSx}>{row.schoolName}</TableCell>
                <TableCell sx={fromSmSx}>{row.classNames.join(", ")}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                  <Button onClick={() => edit(row.schoolId, row.teacherUserId)} size="small" sx={{ my: -0.5 }} variant="text">Sửa lớp</Button>
                  <SchoolRowMenu
                    actions={[
                      { label: "Gán thêm trường", onClick: () => edit(undefined, row.teacherUserId) },
                      { danger: true, label: "Gỡ khỏi trường", onClick: () => setRemoving(row) },
                    ]}
                    label={`Thao tác khác: ${name}, ${row.schoolName}`}
                  />
                </TableCell>
              </TableRow>
            );
          }))}
          {query.data && !rows.length ? (
            <TableRow><TableCell colSpan={4} sx={{ color: "text.secondary" }}>{allRows.length ? "Không có giáo viên khớp bộ lọc." : "Chưa có giáo viên nào phụ trách lớp. Bấm «Gán giáo viên» để bắt đầu."}</TableCell></TableRow>
          ) : null}
        </TableBody>
      </Table>
      {editing && selectedSchool ? (
        <SchoolClassTeachersDialog
          classes={selectedSchool.classes}
          initialTeacherId={editing.teacherId}
          onClose={() => setEditing(null)}
          schoolId={selectedSchool.id}
          schoolPicker={(
            <ErgTextField label="Trường" onChange={(event) => selectSchool(event.target.value)} select value={selectedSchool.id}>
              {schools.map((school) => <MenuItem key={school.id} value={school.id}>{school.name}</MenuItem>)}
            </ErgTextField>
          )}
        />
      ) : null}
      <ErgConfirmDialog
        confirmLabel="Gỡ khỏi trường"
        description={removing ? `${nameOf(removing.teacherUserId)} sẽ không còn phụ trách lớp ${removing.classNames.join(", ")} của ${removing.schoolName}.` : undefined}
        destructive
        loading={clear.isPending}
        onCancel={() => setRemoving(null)}
        onConfirm={() => void remove()}
        open={removing !== null}
        title="Gỡ giáo viên khỏi trường?"
      />
    </SchoolPageShell>
  );
}
