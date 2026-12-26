import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { formatDateVi, todayInput } from "@/domain/formatters/format-date";
import { teachingSheetTokens as sheet } from "@/themes/teaching-sheet-tokens";
import type { TeachingMonthSheet, TeachingRole } from "../../api/timekeeping-teaching-api";
import { confirmationText, teachingTitle } from "../domain/teaching-copy";
import { monthRange, weekNotStarted } from "../domain/teaching-model";
import { classList } from "../domain/total-columns";

// `typography` sets its own family, so it comes first. Borders on two sides only (plus the first cell), or neighbours double up.
const edge = `1px solid ${sheet.line}`;
const cell = { borderBottom: edge, borderRight: edge, "&:first-of-type": { borderLeft: edge }, color: "text.primary", typography: "body1", fontFamily: sheet.fontFamily, px: 1, py: 0.5 } as const;
const headCell = { ...cell, borderTop: edge, fontWeight: "fontWeightBold", textAlign: "center" } as const;
// The second header row starts under a merged cell, so its first cell has no neighbour on the left to borrow a border from.
const weekCell = { ...headCell, "&:first-of-type": { borderLeft: 0 }, whiteSpace: "nowrap" } as const;
const center = { textAlign: "center" } as const;
const line = { typography: "body1", fontFamily: sheet.fontFamily, textAlign: "center" } as const;
const titleLine = { ...line, color: sheet.title, fontWeight: "fontWeightBold" } as const;
/** «GV xác nhận» is for the screen only: the signed paper has no such column. */
const screenOnly = { "@media print": { display: "none" } } as const;

type Props = { data: TeachingMonthSheet; month: string; onOpenTeacher: (teacherId: string) => void; role: TeachingRole };

/** «Bảng thống kê số tiết», as the training office's month tabs: two header rows, one row per teacher × school × subject and the signature. */
export function MonthSheet({ data, month, onOpenTeacher, role }: Props) {
  const weeks = data.weeks ?? [];
  const rows = data.rows ?? [];
  const range = monthRange(month);
  const today = todayInput();
  const fixed = (label: string, width: number, extra?: object) => <TableCell key={label} rowSpan={2} sx={{ ...headCell, width, ...extra }}>{label}</TableCell>;
  return (
    <Box data-teaching-print sx={{ px: 3, py: 2.5 }}>
      <Box sx={{ ...titleLine, width: { xs: "100%", md: 320 } }}>CTY TNHH EDURISE GLOBAL<br />TRUNG TÂM TIN HỌC ERG</Box>
      <Box component="h2" sx={{ ...titleLine, m: 0, mt: 1 }}>{teachingTitle("month", role)}</Box>
      <Box sx={{ ...line, color: sheet.title, fontStyle: "italic", mb: 2 }}>(Từ ngày {formatDateVi(range.from)} đến {formatDateVi(range.to)})</Box>
      <TableContainer sx={{ "@media print": { overflow: "visible" } }}>
        <Table aria-label="Bảng thống kê số tiết" sx={{ borderCollapse: "separate", borderSpacing: 0, fontVariantNumeric: "tabular-nums", minWidth: 960, "@media print": { minWidth: 0, "& th, & td": { typography: "caption", fontFamily: sheet.fontFamily, px: 0.25 }, "& th": { fontWeight: "fontWeightBold" } } }}>
          <TableHead>
            <TableRow>
              {fixed("Stt", 40)}
              {fixed("Trường liên kết", 120)}
              {fixed("Họ và tên giáo viên", 150)}
              {fixed("Môn dạy", 96)}
              {fixed("Lớp dạy", 140)}
              <TableCell colSpan={Math.max(weeks.length, 1)} sx={headCell}>Tháng {month.slice(5)}</TableCell>
              {fixed("Tổng số tiết", 60)}
              {fixed("Ghi chú", 120)}
              {fixed("GV xác nhận", 92, screenOnly)}
            </TableRow>
            <TableRow>
              {weeks.map((week) => <TableCell key={week.index} sx={{ ...weekCell, width: 48 }}>{week.label}</TableCell>)}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, i) => {
              const state = confirmationText(row.confirmation?.status, row.confirmation?.confirmedAt);
              return (
                <TableRow key={`${row.teacherId}-${row.schoolName}-${row.subjectName}`}>
                  <TableCell sx={{ ...cell, ...center }}>{i + 1}</TableCell>
                  <TableCell sx={cell}>{row.schoolName}</TableCell>
                  <TableCell sx={cell}>
                    <Link color="inherit" component="button" disabled={!row.teacherId} onClick={() => row.teacherId && onOpenTeacher(row.teacherId)} sx={{ font: "inherit", textAlign: "left", textDecoration: "none" }} title="Xem từng tiết trong bảng Total" type="button">{row.teacherName}</Link>
                  </TableCell>
                  <TableCell sx={cell}>{row.subjectName}</TableCell>
                  <TableCell sx={cell}>{classList(row.classNames)}</TableCell>
                  {weeks.map((week, w) => (
                    <TableCell key={week.index} sx={{ ...cell, ...center }}>{row.weekTotals?.[w] || (weekNotStarted(week, today) ? "" : 0)}</TableCell>
                  ))}
                  <TableCell sx={{ ...cell, ...center }}>{row.total ?? 0}</TableCell>
                  <TableCell sx={cell}>{row.note ?? row.confirmation?.issueNote}</TableCell>
                  <TableCell sx={{ ...cell, ...center, ...screenOnly, whiteSpace: "nowrap" }}>
                    <ErgStatusChip dot={false} label={state.label} sx={{ "& .MuiChip-label": { px: "10px" } }} tone={state.tone} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      {/* A signature alone on a page signs nothing: it takes the last row with it. */}
      <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 3, breakInside: "avoid", breakBefore: "avoid", "@media print": { mt: 1 } }}>
        <Box sx={{ ...line, width: 280 }}>
          <Box>{role === "ASSISTANT" ? "Trợ giảng" : "Giáo viên"} thỉnh giảng</Box>
          <Box sx={{ fontStyle: "italic" }}>(Ký tên)</Box>
        </Box>
      </Box>
    </Box>
  );
}
