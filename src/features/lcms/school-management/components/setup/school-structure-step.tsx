import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import MenuItem from "@mui/material/MenuItem";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { type SchoolRowAction, SchoolRowMenu } from "@/features/lcms/school-management/components/school-list-parts";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { panelTableSx, SchoolPager, SchoolPanel, Segments } from "@/features/lcms/school-management/components/school-ui";
import type { SchoolTeacher } from "@/features/lcms/school-management/components/setup/school-class-coverage";
import { SchoolClassMergeDialog, SchoolClassRenameDialog } from "@/features/lcms/school-management/components/setup/school-class-dialogs";
import type { SchoolSetupDialog } from "@/features/lcms/school-management/components/setup/use-school-setup-dialogs";
import { usePage } from "@/features/lcms/school-management/components/use-page";
import { useSchoolActions } from "@/features/lcms/school-management/hooks/use-school-actions";
import type { SchoolClass } from "@/features/lcms/school-management/types/school-management-types";
import { schoolTypeMeta, schoolTypeUsesGrades } from "@/features/lcms/school-management/types/school-type-config";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const ALL = "all";
const UNGRADED = "none";

/** The classes of the school: grade, teachers, size, and what can be done with each. */
export function SchoolStructureStep({ onOpenScores, openDialog, teachers }: { onOpenScores: (classId: string) => void; openDialog: (dialog: SchoolSetupDialog) => void; teachers: SchoolTeacher[] }) {
  const { isSaving, mergeClasses, removeClasses, renameClass, selectedSchool: school, updateClassGrade } = useSchoolManagementContext();
  const { canAssignTeachers, canManageClasses } = useSchoolActions();
  const [grade, setGrade] = useState(ALL);
  const [merging, setMerging] = useState(false);
  const [renaming, setRenaming] = useState<SchoolClass | null>(null);
  const [removing, setRemoving] = useState<SchoolClass[] | null>(null);
  const classes = [...(school?.classes ?? [])].sort((a, b) => a.name.localeCompare(b.name, "vi", { numeric: true }));
  const knownGrades = school?.grades ?? [];
  const gradeOf = (item: SchoolClass) => (knownGrades.includes(item.grade) ? item.grade : UNGRADED);
  const page = usePage(classes.filter((item) => grade === ALL || gradeOf(item) === grade), 20, grade);
  if (!school) return null;

  const meta = schoolTypeMeta[school.schoolType];
  const label = meta.classLabel.toLowerCase();
  const usesGrades = schoolTypeUsesGrades(school.schoolType);
  const canManage = canManageClasses && Boolean(school.permissions?.canManageClasses);
  const gradesInUse = [...knownGrades, UNGRADED].filter((item) => classes.some((classroom) => gradeOf(classroom) === item));
  const empty = classes.filter((item) => item.studentCount === 0 && item.version !== undefined);
  const removalHasStudents = removing?.some((item) => item.studentCount > 0) ?? false;
  const teacherNames = (item: SchoolClass) => teachers.filter((teacher) => teacher.classes.some(({ id }) => id === item.id)).map((teacher) => teacher.name).join(", ") || item.homeroomTeacher;

  const actionsOf = (item: SchoolClass): SchoolRowAction[] => {
    const editable = canManage && item.version !== undefined;
    return [
      { label: "Bảng điểm", onClick: () => onOpenScores(item.id) },
      ...(editable ? [{ label: "Đổi tên", onClick: () => setRenaming(item) }] : []),
      ...(canManage && canAssignTeachers ? [{ label: "Phân công giáo viên", onClick: () => openDialog({ kind: "teachers" }) }] : []),
      ...(canManage && classes.length > 1 ? [{ label: "Gộp lớp", onClick: () => setMerging(true) }] : []),
      ...(editable ? [{ danger: true, label: item.studentCount ? "Ngừng lớp" : "Xóa lớp", onClick: () => setRemoving([item]) }] : []),
    ];
  };

  return (
    <>
      <SchoolPanel
        action={usesGrades && gradesInUse.length > 1 ? <Segments label="Khối" onChange={setGrade} options={[[ALL, "Tất cả"], ...gradesInUse.map((item) => [item, item === UNGRADED ? "Chưa gán khối" : `Khối ${item}`] as const)]} value={grade} /> : undefined}
        title={classes.length ? `${classes.length} ${label}` : `Chưa có ${label}`}
      >
        {classes.length ? (
          <TableContainer>
            <Table aria-label={meta.classLabel} sx={{ ...panelTableSx, minWidth: 560 }}>
              <TableHead>
                <TableRow>
                  <TableCell>{meta.classLabel}</TableCell>
                  {usesGrades ? <TableCell>Khối</TableCell> : null}
                  <TableCell>Giáo viên phụ trách</TableCell>
                  <TableCell align="right">Sĩ số</TableCell>
                  <TableCell aria-label="Thao tác" sx={{ width: 56 }} />
                </TableRow>
              </TableHead>
              <TableBody>
                {page.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <ButtonBase onClick={() => onOpenScores(item.id)} sx={{ borderRadius: 1, typography: "subtitle2", "&:hover": { color: "primary.main" }, "&:focus-visible": { boxShadow: t.shadow.focus } }}>{item.name}</ButtonBase>
                    </TableCell>
                    {usesGrades ? (
                      <TableCell sx={{ py: "0 !important" }}>
                        <TextField
                          disabled={!canManageClasses || item.version === undefined}
                          onChange={(event) => void updateClassGrade(item.id, event.target.value)}
                          select
                          size="small"
                          slotProps={{ input: { disableUnderline: true }, select: { displayEmpty: true, SelectDisplayProps: { "aria-label": `Khối của lớp ${item.name}` } } }}
                          value={gradeOf(item) === UNGRADED ? "" : item.grade}
                          variant="standard"
                        >
                          <MenuItem disabled value="">Chưa gán</MenuItem>
                          {knownGrades.map((value) => <MenuItem key={value} value={value}>Khối {value}</MenuItem>)}
                        </TextField>
                      </TableCell>
                    ) : null}
                    <TableCell sx={teacherNames(item) ? undefined : { color: t.statusTint.warning.color }}>{teacherNames(item) || "Chưa phân công"}</TableCell>
                    <TableCell align="right">{item.studentCount}</TableCell>
                    <TableCell align="right" sx={{ py: "0 !important" }}><SchoolRowMenu actions={actionsOf(item)} label={`Thao tác với lớp ${item.name}`} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : <Box sx={{ alignItems: "center", color: "text.secondary", display: "flex", flexWrap: "wrap", gap: 1.5, typography: "body2" }}>{canManageClasses ? <>Thêm tay, từ Excel hoặc Google Sheets.<ErgButton onClick={() => openDialog({ kind: "classes" })} variant="outlined">Thêm {label}</ErgButton></> : `Chưa có ${label} nào.`}</Box>}
        <SchoolPager page={page} />
        {canManage && empty.length ? <ErgButton color="error" onClick={() => setRemoving(empty)} size="small" sx={{ alignSelf: "flex-start" }} variant="text">Xóa {empty.length} lớp chưa có học sinh</ErgButton> : null}
      </SchoolPanel>
      {merging ? <SchoolClassMergeDialog classes={classes} onClose={() => setMerging(false)} onMerge={mergeClasses} saving={isSaving} /> : null}
      {renaming ? <SchoolClassRenameDialog classroom={renaming} existingNames={classes.map((item) => item.name)} onClose={() => setRenaming(null)} onRename={(name) => renameClass(renaming.id, name)} saving={isSaving} /> : null}
      <ErgConfirmDialog
        confirmLabel={removalHasStudents ? "Ngừng lớp" : "Xóa"}
        description={removing?.length === 1 ? `${removalHasStudents ? "Ngừng" : "Xóa"} lớp ${removing[0].name}?` : `Xóa ${removing?.length ?? 0} lớp: ${removing?.map((item) => item.name).join(", ") ?? ""}?`}
        destructive
        impact={removalHasStudents ? "Lớp còn học sinh sẽ ngừng hoạt động và được lưu trữ (ẩn khỏi danh sách), không xóa: dữ liệu học sinh, điểm danh và công dạy giữ nguyên. Muốn chuyển học sinh sang lớp khác, hãy dùng «Gộp lớp»." : "Lớp chưa có học sinh sẽ bị xóa hẳn; có thể nhập lại lớp cùng tên."}
        loading={isSaving}
        onCancel={() => setRemoving(null)}
        onConfirm={() => { if (removing) void removeClasses(removing.map((item) => item.id)).finally(() => setRemoving(null)); }}
        open={Boolean(removing)}
        title={removalHasStudents ? "Ngừng lớp" : "Xóa lớp"}
      />
    </>
  );
}
