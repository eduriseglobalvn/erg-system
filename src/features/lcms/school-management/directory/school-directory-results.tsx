import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import type { ReactNode } from "react";

import { panelTableSx, QualityChip } from "@/features/lcms/school-management/components/school-ui";
import type { DirectoryRow } from "@/features/lcms/school-management/directory/school-directory-model";
import { changeColor } from "@/features/lcms/school-management/monitoring/monitor-kpis";
import { formatCount, formatPercent } from "@/features/lcms/school-management/monitoring/monitor-model";
import { MonitorNameButton } from "@/features/lcms/school-management/monitoring/monitor-ranking-panels";
import { QualityTrend } from "@/features/lcms/school-management/monitoring/quality-trend";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

type Props = { menu: (row: DirectoryRow) => ReactNode; onOpen: (schoolId: string) => void; rows: ReadonlyArray<DirectoryRow> };

// Only a school the server says has none; unknown stays quiet.
const noLocation = (row: DirectoryRow) => row.school.hasLocation === false ? <Box sx={{ color: "warning.dark", ...t.type.note }}>Chưa có vị trí</Box> : null;
const todoSx = (row: DirectoryRow) => ({ color: row.todo ? "error.dark" : "text.secondary", ...t.type.small });
const todoText = (row: DirectoryRow) => row.todo || (row.missingTeachers === 0 ? "Đủ giáo viên" : "");

export function SchoolDirectoryTable({ menu, onOpen, rows }: Props) {
  return (
    <TableContainer>
      <Table aria-label="Danh sách trường" sx={{ ...panelTableSx, minWidth: 900 }}>
        <TableHead>
          <TableRow>
            <TableCell>Trường</TableCell>
            <TableCell align="right">Chất lượng</TableCell>
            <TableCell>Đánh giá</TableCell>
            <TableCell align="right">Học sinh</TableCell>
            <TableCell align="right">Lớp</TableCell>
            <TableCell align="right">Làm bài</TableCell>
            <TableCell align="right">Đi học</TableCell>
            <TableCell>Cần làm</TableCell>
            <TableCell aria-label="Thao tác" sx={{ width: 44 }} />
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow hover key={row.school.id} onClick={() => onOpen(row.school.id)} sx={{ cursor: "pointer" }}>
              <TableCell>
                {/* The row takes the click anywhere; the name is the button for keyboards and screen readers. */}
                <MonitorNameButton onClick={() => undefined}>{row.school.name}</MonitorNameButton>
                <Box sx={{ color: "text.secondary", ...t.type.note }}>{row.where}</Box>
                {noLocation(row)}
              </TableCell>
              <TableCell align="right" sx={{ typography: "h4" }}>{formatCount(row.quality)}</TableCell>
              <TableCell><QualityChip level={row.level} /></TableCell>
              <TableCell align="right">{formatCount(row.students)}</TableCell>
              <TableCell align="right">{formatCount(row.classes)}</TableCell>
              <TableCell align="right">{formatPercent(row.did)}</TableCell>
              <TableCell align="right">{formatPercent(row.attendance)}</TableCell>
              <TableCell sx={todoSx(row)}>{todoText(row)}</TableCell>
              <TableCell align="right" sx={{ py: 0 }}>{menu(row)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export function SchoolDirectoryCards({ menu, onOpen, rows }: Props) {
  return (
    <Box aria-label="Danh sách trường" component="ul" sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fill, minmax(min(262px, 100%), 1fr))", listStyle: "none", m: 0, p: 0 }}>
      {rows.map((row) => (
        <Paper component="li" key={row.school.id} onClick={() => onOpen(row.school.id)} sx={{ cursor: "pointer", display: "flex", flexDirection: "column", overflow: "hidden", "&:hover": { borderColor: t.color.borderStrong } }} variant="outlined">
          <Box sx={{ display: "grid", gap: 1.25, p: 2, pb: 1.25 }}>
            <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1, justifyContent: "space-between" }}>
              <Box sx={{ minWidth: 0 }}>
                <MonitorNameButton onClick={() => undefined}>{row.school.name}</MonitorNameButton>
                <Box sx={{ color: "text.secondary", ...t.type.small }}>{row.where}</Box>
                {noLocation(row)}
              </Box>
              {menu(row)}
            </Box>
            <Box sx={{ alignItems: "center", display: "flex", gap: 1.25 }}>
              <Box component="span" sx={{ fontVariantNumeric: "tabular-nums", ...t.type.ringRank }}>{formatCount(row.quality)}</Box>
              <QualityChip level={row.level} />
              {row.step ? <Box component="span" sx={{ color: changeColor(row.step), ml: "auto", ...t.type.smallStrong }} title="So với 12 tuần trước">{row.step.text}</Box> : null}
            </Box>
          </Box>
          <QualityTrend height={56} level={row.level} values={row.trend} width="100%" />
          <Box sx={{ borderTop: 1, borderColor: t.color.divider, display: "grid", gap: 1, gridTemplateColumns: "repeat(3, minmax(0, 1fr))", px: 2, py: 1.5 }}>
            {([["học sinh", formatCount(row.students)], ["lớp", formatCount(row.classes)], ["làm bài", formatPercent(row.did)]] as const).map(([label, value]) => (
              <Box key={label}>
                <Box sx={{ fontVariantNumeric: "tabular-nums", typography: "h5" }}>{value}</Box>
                <Box sx={{ color: "text.secondary", ...t.type.note }}>{label}</Box>
              </Box>
            ))}
          </Box>
          {todoText(row) ? <Box sx={{ mt: "auto", pb: 1.75, px: 2, ...todoSx(row) }}>{todoText(row)}</Box> : null}
        </Paper>
      ))}
    </Box>
  );
}
