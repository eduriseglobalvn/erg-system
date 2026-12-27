import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";

import type { TeacherType } from "@/features/employee-management/types/employee-management";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import type { TeachingPeriodPage, TeachingRole } from "../../api/timekeeping-teaching-api";
import { dayShading, totalSummary } from "../domain/teaching-model";
import { teachingTitle } from "../domain/teaching-copy";
import { type ColumnKey, TOTAL_COLUMNS } from "../domain/total-columns";
import { gridTd, gridTh, printCell } from "./teaching-sheet-styles";

// Thirteen columns must fit a 1600px screen beside the sidebar: tighter sides than the other grids.
const headCell = { ...gridTh, px: "6px" } as const;
const bodyCell = { ...gridTd, px: "6px" } as const;
// The long texts wrap; every other column keeps one line.
const columnCell: Partial<Record<ColumnKey, object>> = {
  content: { color: t.color.textSecondary, whiteSpace: "normal", minWidth: 160 },
  subject: { whiteSpace: "normal" },
};

type Props = { data: TeachingPeriodPage; onPage: (page: number) => void; role: TeachingRole; teacherType?: TeacherType };

/** «Bảng chi tiết TKB»: header block and one grid row per period of the server page, the 13 columns of the Excel «Total» sheet with every value on every row, alternate days shaded. */
export function TotalSheet({ data, onPage, role, teacherType }: Props) {
  const rows = data.rows ?? [];
  const shaded = dayShading(rows);
  const total = data.total ?? 0;
  return (
    <Box data-teaching-print sx={{ minWidth: 0 }}>
      <Box sx={{ alignItems: "flex-end", display: "flex", justifyContent: "space-between", pb: 1.5, pt: 2, px: 2 }}>
        <Box sx={{ ...t.type.label, color: t.color.textSecondary, lineHeight: 1.5 }}>CTY TNHH EDURISE GLOBAL<br />TRUNG TÂM TIN HỌC ERG</Box>
        <Box component="h2" sx={{ fontSize: "1rem", fontWeight: "fontWeightBold", m: 0, textTransform: "uppercase" }}>{teachingTitle("total", role, teacherType)}</Box>
        <Box sx={{ ...t.type.note, color: "text.secondary", lineHeight: 1.5, textAlign: "right", width: 180 }}>{totalSummary(rows, total)}</Box>
      </Box>
      <TableContainer sx={{ maxHeight: "60vh", "@media print": { maxHeight: "none", overflow: "visible" } }}>
        <Table aria-label="Bảng chi tiết tiết dạy" stickyHeader sx={{ fontVariantNumeric: "tabular-nums", minWidth: 1100, tableLayout: "auto", "@media print": { minWidth: 0, "& th, & td": { ...printCell, whiteSpace: "normal" } } }}>
          <TableHead>
            <TableRow>
              {TOTAL_COLUMNS.map((column) => (
                <TableCell key={column.key} sx={{ ...headCell, textAlign: column.align }}>{column.label}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, i) => (
              <TableRow key={`${row.date}-${row.periodNo}-${row.className}-${row.teacherName}-${i}`}>
                {TOTAL_COLUMNS.map((column) => (
                  <TableCell key={column.key} sx={{ ...bodyCell, textAlign: column.align, ...(shaded[i] ? { bgcolor: t.color.surfaceMuted } : null), ...columnCell[column.key] }}>{column.value(row)}</TableCell>
                ))}
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={TOTAL_COLUMNS.length - 1} sx={{ ...bodyCell, bgcolor: t.color.surfaceSubtle, fontWeight: "fontWeightBold", textAlign: "right" }}>Tổng cộng</TableCell>
              <TableCell sx={{ ...bodyCell, bgcolor: t.color.surfaceSubtle, fontWeight: "fontWeightBold" }}>{total} tiết</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
      {total > (data.size ?? 100) ? (
        <TablePagination
          component="div"
          count={total}
          labelDisplayedRows={({ count, from, to }) => `${from}–${to} / ${count}`}
          onPageChange={(_, next) => onPage(next)}
          page={data.page ?? 0}
          rowsPerPage={data.size ?? 100}
          rowsPerPageOptions={[]}
          sx={{ "@media print": { display: "none" } }}
        />
      ) : null}
    </Box>
  );
}
