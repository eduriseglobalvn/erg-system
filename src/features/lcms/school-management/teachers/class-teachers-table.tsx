import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { type ReactNode, useState } from "react";

import { SchoolBar } from "@/features/lcms/school-management/components/school-list-parts";
import { panelTableSx } from "@/features/lcms/school-management/components/school-ui";
import { formatCount, formatPercent } from "@/features/lcms/school-management/monitoring/monitor-model";
import type { TeacherRow, TeacherSchool } from "@/features/lcms/school-management/teachers/class-teachers-model";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** A teacher of many schools must not push the next teacher off the screen. */
const SHOWN = 3;

function TeacherSchools({ schools }: { schools: ReadonlyArray<TeacherSchool> }) {
  const [open, setOpen] = useState(false);
  const all = open || schools.length <= SHOWN + 1;
  return (
    <>
      {(all ? schools : schools.slice(0, SHOWN)).map((school) => (
        <Box key={school.schoolId}>{school.schoolName} <Box component="span" sx={{ color: "text.secondary" }}>{school.classNames.join(", ")}</Box></Box>
      ))}
      {all ? null : <ButtonBase onClick={() => setOpen(true)} sx={{ borderRadius: 1, color: "primary.main", typography: "subtitle2", "&:focus-visible": { boxShadow: t.shadow.focus } }}>và {schools.length - SHOWN} trường nữa</ButtonBase>}
    </>
  );
}

export function ClassTeachersTable({ menu, rows }: { menu: (row: TeacherRow) => ReactNode; rows: ReadonlyArray<TeacherRow> }) {
  return (
    <TableContainer>
      <Table aria-label="Giáo viên phụ trách" sx={{ ...panelTableSx, minWidth: 860 }}>
        <TableHead>
          <TableRow>
            <TableCell>Giáo viên</TableCell>
            <TableCell>Trường và lớp</TableCell>
            <TableCell align="right">Học sinh</TableCell>
            <TableCell align="right">Sổ đầu bài thiếu</TableCell>
            <TableCell>Học sinh làm bài</TableCell>
            <TableCell align="right">Điểm TB lớp</TableCell>
            <TableCell aria-label="Thao tác" sx={{ width: 44 }} />
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell sx={{ fontWeight: "fontWeightMedium" }}>{row.name}</TableCell>
              <TableCell>
                <TeacherSchools schools={row.schools} />
              </TableCell>
              <TableCell align="right">{formatCount(row.students)}</TableCell>
              <TableCell align="right" sx={row.missing ? { color: "error.dark", fontWeight: "fontWeightMedium" } : { color: "text.secondary" }}>{row.missing === null ? formatCount(null) : row.missing ? `${row.missing} tiết` : "Đủ"}</TableCell>
              <TableCell>
                {row.did === null ? formatPercent(null) : <Box sx={{ alignItems: "center", display: "inline-flex", gap: 1.25 }}><SchoolBar max={100} value={row.did} />{formatPercent(row.did)}</Box>}
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: "fontWeightMedium" }}>{formatCount(row.score)}</TableCell>
              <TableCell align="right" sx={{ py: "0 !important" }}>{menu(row)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
