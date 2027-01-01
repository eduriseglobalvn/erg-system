import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { panelTableSx, SchoolPager, SchoolPanel } from "@/features/lcms/school-management/components/school-ui";
import type { SchoolTeacher } from "@/features/lcms/school-management/components/setup/school-class-coverage";
import type { SchoolSetupDialog } from "@/features/lcms/school-management/components/setup/use-school-setup-dialogs";
import { usePage } from "@/features/lcms/school-management/components/use-page";
import { useSchoolActions } from "@/features/lcms/school-management/hooks/use-school-actions";
import type { SchoolClass } from "@/features/lcms/school-management/types/school-management-types";

export function SchoolTeachersStep({ openDialog, teachers, withoutTeacher }: { openDialog: (dialog: SchoolSetupDialog) => void; teachers: SchoolTeacher[]; withoutTeacher: SchoolClass[] }) {
  const { canAssignTeachers } = useSchoolActions();
  const page = usePage(teachers, 15);
  const gaps = usePage(withoutTeacher, 10);
  return (
    <>
      <SchoolPanel action={canAssignTeachers ? <ErgButton onClick={() => openDialog({ kind: "teachers" })} variant="outlined">Phân công</ErgButton> : undefined} title={teachers.length ? `${teachers.length} giáo viên` : "Chưa có giáo viên"}>
        {teachers.length ? (
          <TableContainer>
            <Table aria-label="Giáo viên của trường" sx={{ ...panelTableSx, minWidth: 460 }}>
              <TableHead><TableRow><TableCell>Giáo viên</TableCell><TableCell>Lớp phụ trách</TableCell><TableCell align="right">Học sinh</TableCell><TableCell aria-label="Thao tác" /></TableRow></TableHead>
              <TableBody>
                {page.items.map((teacher) => (
                  <TableRow key={teacher.id}>
                    <TableCell sx={{ fontWeight: "fontWeightMedium" }}>{teacher.name}</TableCell>
                    <TableCell>{teacher.classes.map((item) => item.name).join(", ")}</TableCell>
                    <TableCell align="right">{teacher.students}</TableCell>
                    <TableCell align="right">{canAssignTeachers ? <ErgButton aria-label={`Sửa lớp của ${teacher.name}`} onClick={() => openDialog({ kind: "teachers", teacherId: teacher.id })} size="small" variant="text">Sửa lớp</ErgButton> : null}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : null}
        <SchoolPager page={page} />
      </SchoolPanel>
      {withoutTeacher.length ? (
        <SchoolPanel title={`${withoutTeacher.length} lớp chưa có giáo viên`}>
          <Table aria-label="Lớp chưa có giáo viên" sx={panelTableSx}>
            <TableHead><TableRow><TableCell>Lớp</TableCell><TableCell align="right">Học sinh</TableCell><TableCell aria-label="Thao tác" /></TableRow></TableHead>
            <TableBody>
              {gaps.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell sx={{ fontWeight: "fontWeightMedium" }}>{item.name}</TableCell>
                  <TableCell align="right">{item.studentCount}</TableCell>
                  <TableCell align="right">{canAssignTeachers ? <ErgButton aria-label={`Gán giáo viên cho lớp ${item.name}`} onClick={() => openDialog({ kind: "teachers" })} size="small" variant="outlined">Gán</ErgButton> : null}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <SchoolPager page={gaps} />
        </SchoolPanel>
      ) : null}
    </>
  );
}
