import AddRoundedIcon from "@mui/icons-material/AddRounded";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import GroupAddRoundedIcon from "@mui/icons-material/GroupAddRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { ClassImportDialog } from "@/features/lcms/school-management/components/class-import-dialog";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolClassTeachersDialog } from "@/features/lcms/school-management/components/setup/school-class-teachers-dialog";
import { SchoolStepSurface } from "@/features/lcms/school-management/components/setup/school-step-surface";
import { useSchoolClassTeachers } from "@/features/lcms/school-management/hooks/use-school-class-teachers";
import { useStudentImportWithAccounts } from "@/features/lcms/school-management/hooks/use-student-import-with-accounts";
import { schoolTypeMeta, schoolTypeUsesGrades } from "@/features/lcms/school-management/types/school-type-config";
import type { SchoolClass, StudentImportRow } from "@/features/lcms/school-management/types/school-management-types";

export function SchoolStructureStep() {
  const { addClasses, isSaving, removeClasses, selectedSchool, updateClassGrade } = useSchoolManagementContext();
  const location = useLocation();
  const navigate = useNavigate();
  // Step 4 (Danh sách học sinh) opens only after the new logins were seen: leaving at once would close their dialog.
  const goToStudents = () => {
    const search = new URLSearchParams(location.searchStr);
    search.set("schoolId", selectedSchool!.id);
    search.set("step", "3");
    void navigate({ href: `${location.pathname}?${search.toString()}` });
  };
  const { credentialsDialog, importStudents } = useStudentImportWithAccounts(goToStudents);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [teachersOpen, setTeachersOpen] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState<SchoolClass[] | null>(null);
  const canManageClasses = Boolean(selectedSchool?.permissions?.canManageClasses);
  const classTeachers = useSchoolClassTeachers(selectedSchool?.id, canManageClasses).query.data?.assignments ?? [];
  const teacherNames = (classId: string) => classTeachers.filter((item) => item.classId === classId).map((item) => item.teacherName).join(", ");
  if (!selectedSchool) return null;
  const meta = schoolTypeMeta[selectedSchool.schoolType];
  const usesGrades = schoolTypeUsesGrades(selectedSchool.schoolType);
  // Mot dong cho moi giao vien duoc gan lop o truong nay: "Ten (9A1, 9A2)".
  const schoolTeachers = [...new Map(classTeachers.map((item) => [item.teacherUserId, item.teacherName]))].map(([teacherId, name]) =>
    `${name} (${selectedSchool.classes.filter((classroom) => classTeachers.some((item) => item.teacherUserId === teacherId && item.classId === classroom.id)).map((classroom) => classroom.name).join(", ")})`);
  const emptyClasses = selectedSchool.classes.filter((classroom) => classroom.studentCount === 0 && classroom.version !== undefined);
  const removalHasStudents = pendingRemoval?.some((classroom) => classroom.studentCount > 0) ?? false;
  const unassignedCount = usesGrades ? selectedSchool.classes.filter((classroom) => !selectedSchool.grades.includes(classroom.grade)).length : 0;

  async function handleImport(classes: Array<Omit<SchoolClass, "id" | "homeroomTeacher">>, students?: StudentImportRow[]) {
    let createdClasses: Array<{ id: string; name: string }> = [];
    if (classes.length > 0) {
      createdClasses = (await addClasses(classes)) ?? [];
    }
    if (students && students.length > 0) {
      const classMap = new Map<string, string>();
      selectedSchool?.classes.forEach((c) => {
        if (c.name) classMap.set(c.name.trim().toLowerCase(), c.id);
      });
      createdClasses.forEach((c) => {
        if (c.name) classMap.set(c.name.trim().toLowerCase(), c.id);
      });

      if (!(await importStudents(students, (row) => classMap.get(row.className.trim().toLowerCase())))) goToStudents();
    }
  }

  return <>
    <SchoolStepSurface
      action={<Button onClick={() => setDialogOpen(true)} startIcon={<AddRoundedIcon />} variant="contained">Tạo / nhập {meta.classLabel.toLowerCase()}</Button>}
      description={usesGrades ? "Khối được sinh tự động theo loại trường; tạo lớp ngay bên dưới trong cùng một mạch công việc." : `${meta.label} không dùng khối; tạo ${meta.classLabel.toLowerCase()} trực tiếp.`}
      eyebrow="Bước 3"
      title="Cơ cấu đào tạo"
    >
      <Paper sx={{ bgcolor: "primary.50", border: "1px solid", borderColor: "primary.100", mb: 2.5, p: 2 }} variant="outlined">
        <Box sx={{ alignItems: { xs: "flex-start", sm: "center" }, display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 1.5, justifyContent: "space-between" }}>
          <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1.25 }}><AutoAwesomeRoundedIcon color="primary" sx={{ mt: 0.25 }} /><Box><Typography sx={{ fontWeight: 600 }}>{usesGrades ? `Đã thiết lập tự động ${selectedSchool.grades.length} khối` : "Cơ cấu không sử dụng khối"}</Typography><Typography color="text.secondary" variant="body2">{meta.description} Năm học hiện hành: {selectedSchool.academicYear}.</Typography></Box></Box>
          <Chip color="primary" label={meta.shortLabel} size="small" />
        </Box>
        {usesGrades ? <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 2 }}>{selectedSchool.grades.map((grade) => { const classCount = selectedSchool.classes.filter((classroom) => classroom.grade === grade).length; return <Chip key={grade} label={`Khối ${grade} · ${classCount} lớp`} sx={{ bgcolor: "background.paper" }} variant="outlined" />; })}</Box> : null}
      </Paper>

      <Box sx={{ alignItems: { xs: "flex-start", sm: "center" }, display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 1, justifyContent: "space-between", mb: 1.25 }}>
        <Box><Typography sx={{ fontWeight: 600 }}>{meta.classLabel}</Typography><Typography color="text.secondary" variant="body2">{selectedSchool.classes.length} {meta.classLabel.toLowerCase()} đã được tạo</Typography></Box>
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
          {unassignedCount ? <Chip color="warning" label={`${unassignedCount} lớp cần gán lại khối`} size="small" /> : null}
          {canManageClasses && emptyClasses.length ? <Button color="error" onClick={() => setPendingRemoval(emptyClasses)} startIcon={<DeleteOutlineRoundedIcon />} variant="outlined">Xóa {emptyClasses.length} lớp chưa có học sinh</Button> : null}
          {canManageClasses && selectedSchool.classes.length ? <Button onClick={() => setTeachersOpen(true)} startIcon={<GroupAddRoundedIcon />} variant="outlined">Giáo viên phụ trách</Button> : null}
        </Box>
      </Box>
      {canManageClasses && selectedSchool.classes.length ? <Typography color="text.secondary" sx={{ mb: 1.25 }} variant="body2">{schoolTeachers.length ? `Giáo viên phụ trách của trường (${schoolTeachers.length}): ${schoolTeachers.join(" · ")}` : "Trường chưa có giáo viên phụ trách. Bấm «Giáo viên phụ trách» để gán."}</Typography> : null}
      <TableContainer sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2 }}><Table size="small"><TableHead><TableRow><TableCell>{meta.classLabel}</TableCell>{usesGrades ? <TableCell>Khối</TableCell> : null}<TableCell>Giáo viên phụ trách</TableCell><TableCell align="right">Sĩ số</TableCell><TableCell>Trạng thái</TableCell>{canManageClasses ? <TableCell aria-label="Thao tác" /> : null}</TableRow></TableHead><TableBody>
        {selectedSchool.classes.map((classroom) => <TableRow hover key={classroom.id}><TableCell sx={{ fontWeight: 600 }}>{classroom.name}</TableCell>{usesGrades ? <TableCell><TextField aria-label={`Khối của lớp ${classroom.name}`} disabled={classroom.version === undefined} helperText={classroom.version === undefined ? "Chưa thể đổi khối của lớp này ở đây." : undefined} onChange={(event) => void updateClassGrade(classroom.id, event.target.value)} select size="small" value={classroom.grade} sx={{ minWidth: 105 }}><MenuItem disabled value="">Chưa gán</MenuItem>{selectedSchool.grades.map((grade) => <MenuItem key={grade} value={grade}>Khối {grade}</MenuItem>)}</TextField></TableCell> : null}<TableCell>{teacherNames(classroom.id) || classroom.homeroomTeacher || "Chưa gán"}</TableCell><TableCell align="right">{classroom.studentCount}</TableCell><TableCell><Chip color="success" label="Đang hoạt động" size="small" /></TableCell>{canManageClasses ? <TableCell align="right"><IconButton aria-label={`Xóa lớp ${classroom.name}`} color="error" disabled={classroom.version === undefined} onClick={() => setPendingRemoval([classroom])} size="small"><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></TableCell> : null}</TableRow>)}
        {!selectedSchool.classes.length ? <TableRow><TableCell colSpan={(usesGrades ? 5 : 4) + (canManageClasses ? 1 : 0)} sx={{ color: "text.secondary", py: 5, textAlign: "center" }}>Chưa có lớp. Chọn “Tạo / nhập” để thêm thủ công, từ Excel hoặc Google Sheets.</TableCell></TableRow> : null}
      </TableBody></Table></TableContainer>
    </SchoolStepSurface>
    {dialogOpen ? <ClassImportDialog classLabel={meta.classLabel} existingClassNames={selectedSchool.classes.map((classroom) => classroom.name)} grades={selectedSchool.grades} onClose={() => setDialogOpen(false)} onImport={handleImport} usesGrades={usesGrades} /> : null}
    {teachersOpen ? <SchoolClassTeachersDialog classes={selectedSchool.classes} onClose={() => setTeachersOpen(false)} schoolId={selectedSchool.id} /> : null}
    {credentialsDialog}
    <ErgConfirmDialog
      confirmLabel="Xóa"
      description={pendingRemoval?.length === 1 ? `Xóa lớp ${pendingRemoval[0].name}?` : `Xóa ${pendingRemoval?.length ?? 0} lớp: ${pendingRemoval?.map((classroom) => classroom.name).join(", ") ?? ""}?`}
      destructive
      impact={removalHasStudents ? "Lớp còn học sinh sẽ được lưu trữ (ẩn khỏi danh sách), dữ liệu học sinh giữ nguyên." : "Lớp chưa có học sinh sẽ bị xóa hẳn; có thể nhập lại lớp cùng tên."}
      loading={isSaving}
      onCancel={() => setPendingRemoval(null)}
      onConfirm={() => { if (pendingRemoval) void removeClasses(pendingRemoval.map((classroom) => classroom.id)).finally(() => setPendingRemoval(null)); }}
      open={Boolean(pendingRemoval)}
      title="Xóa lớp"
    />
  </>;
}
