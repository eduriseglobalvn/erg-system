import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Skeleton from "@mui/material/Skeleton";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { panelTableSx } from "@/features/lcms/school-management/components/school-ui";
import { awaitsWithdrawalDecision, isAway } from "@/features/lcms/school-management/components/setup/school-student-roll-actions";
import { PendingStudentActions } from "@/features/lcms/school-management/components/students/school-student-directory/pending-student-actions";
import { studentStatusMeta } from "@/features/lcms/school-management/components/students/school-student-directory/student-directory-utils";
import { formatCount } from "@/features/lcms/school-management/monitoring/monitor-model";
import type { PartnerSchool, SchoolStudent } from "@/features/lcms/school-management/types/school-management-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const fromSm = { display: { xs: "none", sm: "table-cell" } } as const;

/** One page of students; the chosen one is marked, its profile stands beside the list. */
export function StudentList({ onPick, school, selectedId, students }: { onPick: (student: SchoolStudent) => void; school: PartnerSchool; selectedId?: string; students: SchoolStudent[] | undefined }) {
  const subjectNames = new Map(school.subjects.map((subject) => [subject.id, subject.name]));
  return (
    <Table aria-label="Danh sách học sinh" sx={panelTableSx}>
      <TableHead>
        <TableRow>
          <TableCell>Học sinh</TableCell>
          <TableCell sx={fromSm}>Lớp</TableCell>
          <TableCell sx={fromSm}>Môn đang học</TableCell>
          <TableCell align="right">Điểm TB</TableCell>
          <TableCell>Trạng thái</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {!students ? Array.from({ length: 8 }, (_, index) => <TableRow key={index}><TableCell colSpan={5}><Skeleton /></TableCell></TableRow>) : null}
        {students?.map((student) => {
          const meta = awaitsWithdrawalDecision(student) ? { label: "Chờ duyệt nghỉ", tone: "warning" as const } : studentStatusMeta[student.status];
          const className = student.className || "Chưa xếp lớp";
          const subjects = student.subjectIds.map((id) => subjectNames.get(id)).filter(Boolean).join(", ") || (student.subjectIds.length ? `${student.subjectIds.length} môn` : "");
          return (
            <TableRow aria-selected={student.id === selectedId} hover key={student.id} onClick={() => onPick(student)} selected={student.id === selectedId} sx={{ cursor: "pointer", ...(isAway(student) ? { "& > td": { color: "text.secondary" } } : {}) }}>
              <TableCell>
                <ButtonBase aria-label={`Mở hồ sơ ${student.fullName}`} sx={{ borderRadius: 1, textAlign: "left", typography: "subtitle2", "&:focus-visible": { boxShadow: t.shadow.focus } }}>{student.fullName}</ButtonBase>
                <Box sx={{ color: "text.secondary", ...t.type.note }}><Box component="span" sx={{ display: { sm: "none" } }}>{className} · </Box>{student.code}</Box>
              </TableCell>
              <TableCell sx={fromSm}>{className}</TableCell>
              <TableCell sx={{ ...fromSm, ...(subjects ? {} : { color: t.statusTint.warning.color }) }}>{subjects || "Chưa xếp môn"}</TableCell>
              <TableCell align="right" sx={{ fontWeight: "fontWeightMedium" }}>{formatCount(student.averageScore ?? null)}</TableCell>
              <TableCell>
                <ErgStatusChip label={meta.label} tone={meta.tone} />
                {student.status === "pending" ? <PendingStudentActions schoolId={school.id} studentId={student.id} /> : null}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
