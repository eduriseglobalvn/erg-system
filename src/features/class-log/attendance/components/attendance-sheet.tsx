import { useMemo, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgErrorState, ErgLoadingSkeleton } from "@/components/erg-mui/erg-feedback";
import { inputDateToVi } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

import { loadClassWeek, loadClassYear } from "../../api/class-log-api";
import { classLogQueryKeys } from "../../api/class-log-query-keys";
import { shortDateVi, weekdayVi } from "../../domain/class-log-week";
import type { AttendanceStudent } from "../attendance-model";
import { exportAttendance, sheetRows, totalsRows } from "../attendance-export";
import { attendanceTotals, buildAttendanceSheet, monthRange, rangeOfYear, weekStartsBetween, type SheetMark, type SheetRange } from "../attendance-sheet-model";
import { AttendanceTotalsTable } from "./attendance-totals-table";

type Props = {
  className: string;
  classId: string;
  date: string;
  onOpenDate: (date: string) => void;
  students: AttendanceStudent[];
  subjectId?: string | null;
  subjectName: string;
};

const { classLog, color } = ergEnterpriseTokens;
const MARK_COLOR: Record<SheetMark, string> = { "": color.textMuted, K: classLog.absentK.color, P: classLog.absentP.color, x: color.textMuted };
const RANGES: { label: string; value: SheetRange }[] = [
  { label: "Tháng", value: "month" },
  { label: "Học kỳ I", value: "hk1" },
  { label: "Học kỳ II", value: "hk2" },
  { label: "Cả năm học", value: "year" },
];
const STT_W = 44;
const NAME_W = 200;
const HEAD_H = 30;

const cell = { borderBottom: `1px solid ${color.divider}`, borderRight: `1px solid ${color.divider}`, px: 1, py: 0.75, textAlign: "center", whiteSpace: "nowrap" } as const;
const head = { ...cell, bgcolor: color.surfaceMuted, color: color.textMuted, position: "sticky", zIndex: 2 } as const;
const stickyLeft = (left: number, bg: string) => ({ bgcolor: bg, left, position: "sticky", zIndex: 1 }) as const;

/** Bảng tổng: the month sheet with one column per period, or a term / the school year as K/P totals per student. */
export function AttendanceSheet({ className, classId, date, onOpenDate, students, subjectId, subjectName }: Props) {
  const [range, setRange] = useState<SheetRange>("month");
  const isMonth = range === "month";
  const month = monthRange(date);
  const weekQueries = useQueries({
    queries: (isMonth ? weekStartsBetween(month.from, month.to) : []).map((weekStart) => ({
      queryFn: ({ signal }: { signal: AbortSignal }) => loadClassWeek({ classId, weekStart }, signal),
      queryKey: classLogQueryKeys.classWeek(classId, weekStart),
      staleTime: 15_000,
    })),
  });
  const yearQuery = useQuery({
    enabled: !isMonth,
    queryFn: ({ signal }) => loadClassYear({ classId, date, subjectId }, signal),
    queryKey: classLogQueryKeys.classYear(classId, date, subjectId ?? ""),
    staleTime: 60_000,
  });
  const pending = isMonth ? weekQueries.some((q) => q.isPending) : yearQuery.isPending;
  const failed = isMonth ? weekQueries.find((q) => q.isError) : yearQuery.isError ? yearQuery : undefined;
  const bounds = isMonth ? month : yearQuery.data ? rangeOfYear(range, yearQuery.data) : null;
  const periods = useMemo(
    () => (isMonth ? weekQueries.flatMap((q) => q.data?.days.flatMap((day) => day.periods) ?? []) : yearQuery.data?.periods ?? []),
    [isMonth, weekQueries, yearQuery.data],
  );
  const sheet = useMemo(
    () => buildAttendanceSheet(periods, students, { from: bounds?.from ?? "", subjectId, subjectName, to: bounds?.to ?? "" }),
    [periods, bounds?.from, bounds?.to, students, subjectId, subjectName],
  );
  const totals = useMemo(() => attendanceTotals(sheet), [sheet]);
  const rangeLabel = RANGES.find((r) => r.value === range)?.label ?? "";
  const yearLabel = yearQuery.data ? `năm học ${yearQuery.data.from.slice(0, 4)}–${yearQuery.data.to.slice(0, 4)}` : "";
  const title = isMonth ? `tháng ${date.slice(5, 7)}/${date.slice(0, 4)}` : `${range === "year" ? "cả" : rangeLabel.toLowerCase()} ${yearLabel}`.trim();
  const exportExcel = () =>
    void exportAttendance(isMonth ? sheetRows(sheet) : totalsRows(totals), `diem-danh-${className}-${isMonth ? date.slice(0, 7) : `${range}-${yearQuery.data?.from.slice(0, 4) ?? ""}`}.xlsx`);

  let body;
  if (pending) body = <Box aria-busy="true" sx={{ p: 2 }}><ErgLoadingSkeleton /></Box>;
  else if (failed) body = <ErgErrorState action={<ErgButton onClick={() => void failed.refetch()} variant="outlined">Thử lại</ErgButton>} description="Không tải được dữ liệu." title="Lỗi tải" />;
  else if (!sheet.columns.length) body = <ErgEmptyState description={`${isMonth ? "Tháng này" : "Khoảng này"} lớp chưa có tiết nào của môn trong thời khoá biểu.`} title="Chưa có buổi học" />;
  else if (!isMonth) body = <AttendanceTotalsTable totals={totals} />;
  else body = <MonthTable onOpenDate={onOpenDate} sheet={sheet} />;

  return (
    <>
      <Box sx={{ alignItems: "center", borderBottom: `1px solid ${color.divider}`, display: "flex", flexWrap: "wrap", gap: 1, px: 2, py: 1.5 }}>
        <Box sx={{ flex: "1 1 240px" }}>
          <Typography variant="subtitle1">Bảng điểm danh {className} · {subjectName} · {title}</Typography>
          <Typography color="text.secondary" variant="caption">
            Sĩ số {students.length} · {isMonth ? "đổi tháng bằng ô ngày phía trên" : bounds ? `${inputDateToVi(bounds.from)} – ${inputDateToVi(bounds.to)} · ${totals.sessions} buổi đã học` : ""}
          </Typography>
        </Box>
        <Box role="group" aria-label="Khoảng thời gian" sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
          {RANGES.map((r) => (
            <ErgButton aria-pressed={range === r.value} key={r.value} onClick={() => setRange(r.value)} variant={range === r.value ? "outlined" : "text"}>{r.label}</ErgButton>
          ))}
        </Box>
        <ErgButton disabled={pending || Boolean(failed) || !sheet.columns.length} onClick={exportExcel} variant="text">Xuất Excel</ErgButton>
      </Box>
      {body}
    </>
  );
}

function MonthTable({ onOpenDate, sheet }: { onOpenDate: (date: string) => void; sheet: ReturnType<typeof buildAttendanceSheet> }) {
  return (
    <Box sx={{ maxHeight: "calc(100vh - 260px)", overflow: "auto" }}>
      <Box component="table" sx={{ borderCollapse: "separate", borderSpacing: 0, minWidth: "100%", typography: "body2" }}>
        <thead>
          <tr>
            <Box component="th" rowSpan={2} sx={{ ...head, ...stickyLeft(0, color.surfaceMuted), minWidth: STT_W, top: 0, zIndex: 3 }}>STT</Box>
            <Box component="th" rowSpan={2} sx={{ ...head, ...stickyLeft(STT_W, color.surfaceMuted), minWidth: NAME_W, textAlign: "left", top: 0, zIndex: 3 }}>Họ và tên</Box>
            {sheet.weeks.map((week) => (
              <Box component="th" colSpan={week.columns.length} key={week.weekStart} sx={{ ...head, height: HEAD_H, top: 0 }}>Tuần {shortDateVi(week.weekStart)}</Box>
            ))}
            <Box component="th" rowSpan={2} sx={{ ...head, color: classLog.absentK.color, top: 0 }}>Vắng K</Box>
            <Box component="th" rowSpan={2} sx={{ ...head, color: classLog.absentP.color, top: 0 }}>Vắng P</Box>
          </tr>
          <tr>
            {sheet.columns.map((column) => (
              <Box component="th" key={column.key} sx={{ ...head, p: 0, top: HEAD_H }}>
                <ButtonBase
                  aria-label={`Điểm danh ${weekdayVi(column.date)} ${shortDateVi(column.date)} tiết ${column.periodNo}`}
                  onClick={() => onOpenDate(column.date)}
                  sx={{ display: "flex", flexDirection: "column", px: 1, py: 0.5, width: "100%" }}
                >
                  <Typography component="span" variant="caption">{shortDateVi(column.date)}</Typography>
                  <Typography color="text.secondary" component="span" variant="caption">T{column.periodNo}</Typography>
                </ButtonBase>
              </Box>
            ))}
          </tr>
        </thead>
        <tbody>
          {sheet.rows.map((row, index) => (
            <tr key={row.student.id}>
              <Box component="td" sx={{ ...cell, ...stickyLeft(0, color.surface), color: color.textMuted }}>{index + 1}</Box>
              <Box component="td" sx={{ ...cell, ...stickyLeft(STT_W, color.surface), textAlign: "left" }}>{row.student.name}</Box>
              {row.marks.map((mark, i) => (
                <Box component="td" key={sheet.columns[i].key} sx={{ ...cell, bgcolor: mark === "K" ? classLog.absentK.bg : mark === "P" ? classLog.absentP.bg : undefined, color: MARK_COLOR[mark], fontWeight: mark === "x" ? undefined : "fontWeightMedium" }}>
                  {mark}
                </Box>
              ))}
              <Box component="td" sx={{ ...cell, color: row.absentUnexcused ? classLog.absentK.color : color.textMuted }}>{row.absentUnexcused}</Box>
              <Box component="td" sx={{ ...cell, color: row.absentExcused ? classLog.absentP.color : color.textMuted }}>{row.absentExcused}</Box>
            </tr>
          ))}
        </tbody>
      </Box>
      <Typography color="text.secondary" component="p" sx={{ px: 2, py: 1 }} variant="caption">
        x có mặt · K vắng không phép · P vắng có phép · ô trống: tiết chưa diễn ra. Bấm ngày để điểm danh tiết đó.
      </Typography>
    </Box>
  );
}
