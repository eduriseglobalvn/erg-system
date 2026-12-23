import AddRoundedIcon from "@mui/icons-material/AddRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDataTableShell, ErgTable } from "@/components/erg-mui/erg-table";
import type { SchoolClassTeachers } from "@/features/lcms/school-management/api/school-management-api";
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

  return (
    <SchoolPageShell
      action={<Button disabled={!selectedSchool} onClick={() => edit(undefined)} startIcon={<AddRoundedIcon />} variant="contained">Gán giáo viên</Button>}
      description="Giáo viên phụ trách lớp ở từng trường. Giáo viên thấy trường và các lớp này trong cổng giáo viên."
      title="Giáo viên phụ trách"
      unscoped
    >
      {withoutTeacher.length ? (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {withoutTeacher.length} lớp của {selectedSchool?.name} chưa có giáo viên phụ trách: {withoutTeacher.join(", ")}. Bấm «Gán giáo viên» để phân công.
        </Alert>
      ) : null}
      <ErgDataTableShell
        scrollLabel="Danh sách giáo viên phụ trách"
        toolbar={(
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, p: 2 }}>
            <ErgTextField label="Tìm giáo viên" onChange={(event) => setSearch(event.target.value)} size="small" sx={{ maxWidth: 320, minWidth: 220 }} value={search} />
            <ErgTextField label="Trường" onChange={(event) => { setSchoolFilter(event.target.value); if (event.target.value) selectSchool(event.target.value); }} select size="small" sx={{ maxWidth: 320, minWidth: 220 }} value={schoolFilter}>
              <MenuItem value="">Tất cả trường</MenuItem>
              {rowSchools.map(([id, name]) => <MenuItem key={id} value={id}>{name}</MenuItem>)}
            </ErgTextField>
          </Box>
        )}
      >
        <ErgTable aria-label="Giáo viên phụ trách">
          <TableHead>
            <TableRow><TableCell>Giáo viên</TableCell><TableCell>Trường</TableCell><TableCell>Lớp phụ trách</TableCell><TableCell align="right">Thao tác</TableCell></TableRow>
          </TableHead>
          <TableBody>
            {query.isPending ? Array.from({ length: 3 }, (_, index) => (
              <TableRow key={index}><TableCell colSpan={4}><Skeleton /></TableCell></TableRow>
            )) : rows.map((row) => (
              <TableRow key={`${row.teacherUserId}-${row.schoolId}`}>
                <TableCell>{nameOf(row.teacherUserId)}</TableCell>
                <TableCell>{row.schoolName}</TableCell>
                <TableCell>{row.classNames.join(", ")}</TableCell>
                <TableCell align="right">
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, justifyContent: "flex-end" }}>
                    <Button onClick={() => edit(row.schoolId, row.teacherUserId)} size="small" variant="text">Sửa lớp</Button>
                    <Button onClick={() => edit(undefined, row.teacherUserId)} size="small" variant="text">Gán thêm trường</Button>
                    <Button color="error" onClick={() => setRemoving(row)} size="small" variant="text">Gỡ khỏi trường</Button>
                  </Box>
                </TableCell>
              </TableRow>
            ))}
            {!query.isPending && !rows.length ? (
              <TableRow><TableCell colSpan={4}><Typography color="text.secondary" sx={{ py: 2, textAlign: "center" }} variant="body2">{allRows.length ? "Không có giáo viên khớp bộ lọc." : "Chưa có giáo viên nào phụ trách lớp. Bấm «Gán giáo viên» để bắt đầu."}</Typography></TableCell></TableRow>
            ) : null}
          </TableBody>
        </ErgTable>
      </ErgDataTableShell>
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
