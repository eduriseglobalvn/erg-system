import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

import type { attendanceTotals } from "../attendance-sheet-model";

const { classLog, color } = ergEnterpriseTokens;

const cell = { borderBottom: `1px solid ${color.divider}`, borderRight: `1px solid ${color.divider}`, px: 2, py: 1.5, textAlign: "center", whiteSpace: "nowrap" } as const;
const head = { ...cell, bgcolor: color.surfaceMuted, color: color.textMuted, position: "sticky", top: 0, zIndex: 1 } as const;

/** Term or school year: one row per student with sessions held, K, P and the attendance rate — no per-day columns. */
export function AttendanceTotalsTable({ totals }: { totals: ReturnType<typeof attendanceTotals> }) {
  return (
    <Box sx={{ maxHeight: "calc(100vh - 260px)", overflow: "auto" }}>
      <Box component="table" sx={{ borderCollapse: "separate", borderSpacing: 0, minWidth: "100%", typography: "body2" }}>
        <thead>
          <tr>
            <Box component="th" sx={{ ...head, width: 44 }}>STT</Box>
            <Box component="th" sx={{ ...head, textAlign: "left" }}>Họ và tên</Box>
            <Box component="th" sx={head}>Số buổi</Box>
            <Box component="th" sx={head}>Có mặt</Box>
            <Box component="th" sx={{ ...head, color: classLog.absentK.color }}>Vắng K</Box>
            <Box component="th" sx={{ ...head, color: classLog.absentP.color }}>Vắng P</Box>
            <Box component="th" sx={head}>Chuyên cần</Box>
          </tr>
        </thead>
        <tbody>
          {totals.rows.map((row, index) => (
            <tr key={row.student.id}>
              <Box component="td" sx={{ ...cell, color: color.textMuted }}>{index + 1}</Box>
              <Box component="td" sx={{ ...cell, textAlign: "left", width: "100%" }}>{row.student.name}</Box>
              <Box component="td" sx={{ ...cell, color: color.textMuted }}>{totals.sessions}</Box>
              <Box component="td" sx={cell}>{row.present}</Box>
              <Box component="td" sx={{ ...cell, bgcolor: row.absentUnexcused ? classLog.absentK.bg : undefined, color: row.absentUnexcused ? classLog.absentK.color : color.textMuted }}>{row.absentUnexcused}</Box>
              <Box component="td" sx={{ ...cell, bgcolor: row.absentExcused ? classLog.absentP.bg : undefined, color: row.absentExcused ? classLog.absentP.color : color.textMuted }}>{row.absentExcused}</Box>
              <Box component="td" sx={cell}>{row.rate === null ? "—" : `${String(row.rate).replace(".", ",")}%`}</Box>
            </tr>
          ))}
        </tbody>
      </Box>
      <Typography color="text.secondary" component="p" sx={{ px: 2, py: 1 }} variant="caption">
        Số buổi: tiết của môn đã diễn ra trong khoảng · K vắng không phép · P vắng có phép · chuyên cần = có mặt / số buổi.
      </Typography>
    </Box>
  );
}
