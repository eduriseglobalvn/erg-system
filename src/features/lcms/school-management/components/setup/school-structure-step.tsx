import AddRoundedIcon from "@mui/icons-material/AddRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import GroupAddRoundedIcon from "@mui/icons-material/GroupAddRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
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
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export function SchoolStructureStep() {
  const { addClasses, isSaving, removeClasses, selectedSchool, updateClassGrade } = useSchoolManagementContext();
  const location = useLocation();
  const navigate = useNavigate();
  // The students tab opens only after the new logins were seen: leaving at once would close their dialog.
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
  const emptyClasses = selectedSchool.classes.filter((classroom) => classroom.studentCount === 0 && classroom.version !== undefined);
  const removalHasStudents = pendingRemoval?.some((classroom) => classroom.studentCount > 0) ?? false;
  const gradesInUse = usesGrades ? selectedSchool.grades.map((grade) => ({ grade, classCount: selectedSchool.classes.filter((classroom) => classroom.grade === grade).length })).filter((item) => item.classCount > 0) : [];
  const unassignedCount = usesGrades ? selectedSchool.classes.filter((classroom) => !selectedSchool.grades.includes(classroom.grade)).length : 0;

  async function handleImport(classes: Array<Omit<SchoolClass, "id" | "homeroomTeacher">>, students?: StudentImportRow[]) {
    // With students, the new classes go in the same request: a failed import leaves no classes behind.
    if (!students?.length) {
      if (classes.length > 0) await addClasses(classes);
      return;
    }
    const classMap = new Map(selectedSchool?.classes.filter((c) => c.name).map((c) => [c.name.trim().toLowerCase(), c.id]));
    if (!(await importStudents(students, (row) => classMap.get(row.className.trim().toLowerCase()), classes))) goToStudents();
  }

  return <>
    <SchoolStepSurface
      action={<>
        {canManageClasses && selectedSchool.classes.length ? <Button onClick={() => setTeachersOpen(true)} startIcon={<GroupAddRoundedIcon />} variant="outlined">Giáo viên phụ trách</Button> : null}
        <Button onClick={() => setDialogOpen(true)} startIcon={<AddRoundedIcon />} variant="contained">Tạo / nhập {meta.classLabel.toLowerCase()}</Button>
      </>}
      description={`${selectedSchool.classes.length} ${meta.classLabel.toLowerCase()} · năm học ${selectedSchool.academicYear}${usesGrades ? "" : " · không dùng khối"}`}
      title={meta.classLabel}
    >
      {/* Grades come from the school type; only those in use are listed, so the row stays one line. */}
      {usesGrades || unassignedCount || (canManageClasses && emptyClasses.length) ? (
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, mb: 1.5 }}>
          {gradesInUse.map(({ grade, classCount }) => <Chip key={grade} label={`Khối ${grade} · ${classCount} lớp`} size="small" variant="outlined" />)}
          {usesGrades && !gradesInUse.length ? <Typography color="text.secondary" variant="body2">{meta.description}</Typography> : null}
          {unassignedCount ? <Chip color="warning" label={`${unassignedCount} lớp cần gán lại khối`} size="small" /> : null}
          {canManageClasses && emptyClasses.length ? <Button color="error" onClick={() => setPendingRemoval(emptyClasses)} size="small" startIcon={<DeleteOutlineRoundedIcon />} sx={{ ml: { sm: "auto" } }} variant="text">Xóa {emptyClasses.length} lớp chưa có học sinh</Button> : null}
        </Box>
      ) : null}
      <TableContainer sx={{ border: "1px solid", borderColor: "divider", borderRadius: `${t.radius.sm}px`, maxHeight: { md: "calc(100vh - 330px)" }, minHeight: { md: 240 } }}><Table size="small" stickyHeader><TableHead><TableRow><TableCell>{meta.classLabel}</TableCell>{usesGrades ? <TableCell>Khối</TableCell> : null}<TableCell>Giáo viên phụ trách</TableCell><TableCell align="right">Sĩ số</TableCell>{canManageClasses ? <TableCell aria-label="Thao tác" /> : null}</TableRow></TableHead><TableBody>
        {selectedSchool.classes.map((classroom) => <TableRow hover key={classroom.id}><TableCell sx={{ fontWeight: "fontWeightMedium" }}>{classroom.name}</TableCell>{usesGrades ? <TableCell><TextField aria-label={`Khối của lớp ${classroom.name}`} disabled={classroom.version === undefined} helperText={classroom.version === undefined ? "Chưa thể đổi khối của lớp này ở đây." : undefined} onChange={(event) => void updateClassGrade(classroom.id, event.target.value)} select size="small" value={classroom.grade} sx={{ minWidth: 105 }}><MenuItem disabled value="">Chưa gán</MenuItem>{selectedSchool.grades.map((grade) => <MenuItem key={grade} value={grade}>Khối {grade}</MenuItem>)}</TextField></TableCell> : null}<TableCell sx={{ color: teacherNames(classroom.id) || classroom.homeroomTeacher ? "text.primary" : "text.secondary" }}>{teacherNames(classroom.id) || classroom.homeroomTeacher || "Chưa phân công"}</TableCell><TableCell align="right">{classroom.studentCount}</TableCell>{canManageClasses ? <TableCell align="right"><IconButton aria-label={`Xóa lớp ${classroom.name}`} color="error" disabled={classroom.version === undefined} onClick={() => setPendingRemoval([classroom])} size="small"><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></TableCell> : null}</TableRow>)}
        {!selectedSchool.classes.length ? <TableRow><TableCell colSpan={(usesGrades ? 4 : 3) + (canManageClasses ? 1 : 0)} sx={{ color: "text.secondary", py: 5, textAlign: "center" }}>Chưa có lớp. Chọn “Tạo / nhập” để thêm thủ công, từ Excel hoặc Google Sheets.</TableCell></TableRow> : null}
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
