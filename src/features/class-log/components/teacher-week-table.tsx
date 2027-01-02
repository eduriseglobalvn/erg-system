import { memo } from "react";
import Box from "@mui/material/Box";
import InputBase from "@mui/material/InputBase";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

import { ergCardSx } from "@/components/erg-mui/erg-card-parts";
import { ErgTable } from "@/components/erg-mui/erg-table";
import { todayInput } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import type { ClassLogPeriod, ClassLogWeek } from "../api/class-log-api";
import { absenteesText, classLogText, lagText } from "../domain/class-log-copy";
import { buildTeacherRows, lessonsOf, reachedPeriod, splitLessons, type DayRow, type PeriodRow } from "../domain/class-log-model";
import type { EntryPatch } from "../hooks/lesson-log-drafts";
import { ActualPeriodSelect } from "./actual-period-select";
import { bodyCellSx, ConfirmPill, headCellSx, LagNote } from "./class-log-ui";

const columns: ReadonlyArray<{ label: string; width: number; center?: boolean }> = [
  { label: "Tiết", width: 52, center: true }, { label: "Lớp", width: 104 }, { label: "Học sinh vắng", width: 140 },
  { label: "PPCT", width: 64, center: true }, { label: "Tiết thực tế", width: 112 },
  { label: "Bài dạy", width: 0 }, { label: "Nhận xét", width: 200 }, { label: "Trạng thái", width: 196 },
];

type Props = {
  week: ClassLogWeek;
  drafts: Record<string, EntryPatch>;
  onEdit: (period: ClassLogPeriod, patch: EntryPatch) => void;
};

/** One card per day; a day without periods keeps only its heading line. */
export function TeacherWeekTable({ week, drafts, onEdit }: Props) {
  const today = todayInput();
  const days: Array<{ head: DayRow; rows: PeriodRow[] }> = [];
  for (const row of buildTeacherRows(week)) {
    if (row.kind === "day") days.push({ head: row, rows: [] });
    else days.at(-1)?.rows.push(row);
  }
  return days.map(({ head, rows }) => (
    <Box component="section" key={head.date}>
      <Box sx={{ alignItems: "baseline", display: "flex", gap: 1, mb: head.empty ? 0 : 1, px: 0.5 }}>
        <Typography color={head.empty ? "text.secondary" : undefined} component="h2" variant="subtitle1">{`${head.weekday}, ${head.shortDate}${head.date === today ? " · hôm nay" : ""}`}</Typography>
        <Typography color="text.secondary" component="span" sx={t.type.small}>{head.meta}</Typography>
      </Box>
      {head.empty ? null : (
        <Box sx={{ ...ergCardSx, overflowX: "auto" }}>
          <ErgTable aria-label={`Sổ đầu bài ${head.weekday} ${head.shortDate}`} sx={{ minWidth: 1040, tableLayout: "fixed", "& tbody tr:last-of-type td": { borderBottom: 0 } }}>
            <TableHead>
              <TableRow>
                {columns.map((c) => (
                  <TableCell key={c.label} sx={{ ...headCellSx, textAlign: c.center ? "center" : "left", width: c.width || undefined }}>{c.label}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => <PeriodRowView draft={drafts[row.key]} key={row.key} onEdit={onEdit} period={row.period} />)}
            </TableBody>
          </ErgTable>
        </Box>
      )}
    </Box>
  ));
}

const PeriodRowView = memo(function PeriodRowView({ period, draft, onEdit }: { period: ClassLogPeriod; draft?: EntryPatch; onEdit: Props["onEdit"] }) {
  const lessons = lessonsOf({ actualPeriod: draft?.actualPeriod ?? period.actualPeriod, extraPeriods: draft?.extraPeriods ?? period.extraPeriods });
  const actual = reachedPeriod({ actualPeriod: lessons[0]!, extraPeriods: lessons.slice(1) });
  const comment = draft?.comment ?? period.comment ?? "";
  const lag = lagText(period.ppctPeriod, actual);
  const warn = actual !== period.ppctPeriod;
  const editable = period.started && !period.locked;
  const absent = period.absentees.length > 0;
  const label = `${period.className} · tiết ${period.periodNo}`;
  const cell = { ...bodyCellSx, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } as const;
  return (
    <TableRow sx={warn ? { bgcolor: t.classLog.rowLag } : undefined}>
      <TableCell sx={{ ...cell, color: t.color.textMuted, textAlign: "center" }}>{period.periodNo}</TableCell>
      <TableCell sx={cell}>
        <Typography noWrap variant="subtitle2">{period.className}</Typography>
        <Typography color="text.secondary" component="p" noWrap variant="caption">{period.subjectName}</Typography>
      </TableCell>
      <TableCell sx={{ ...cell, color: absent ? t.classLog.absentK.color : t.classLog.placeholder }}>{absenteesText(period.absentees)}</TableCell>
      <TableCell sx={{ ...cell, color: t.color.textMuted, textAlign: "center" }}>{period.ppctPeriod}</TableCell>
      <TableCell sx={cell}>
        <ActualPeriodSelect disabled={!editable} lessons={lessons} label={`Tiết thực tế · ${label}`} lagging={warn} onChange={(picked) => onEdit(period, splitLessons(picked))} ppct={period.ppctPeriod} curriculumPeriodCount={period.curriculumPeriodCount} />
      </TableCell>
      <TableCell sx={{ ...bodyCellSx, py: 0.5 }}>
        <Typography noWrap sx={{ fontSize: t.type.small.fontSize }}>{period.lessonTitle ?? classLogText.noLesson}</Typography>
        {lag ? <LagNote text={lag} /> : null}
      </TableCell>
      <TableCell sx={cell}>
        <InputBase
          disabled={!editable}
          fullWidth
          inputProps={{ "aria-label": `Nhận xét · ${label}`, maxLength: 500 }}
          onChange={(event) => onEdit(period, { comment: event.target.value })}
          placeholder={period.locked ? classLogText.locked : period.started ? classLogText.commentPlaceholder : classLogText.notStarted}
          sx={{ color: t.color.textSecondary, fontSize: t.type.small.fontSize }}
          value={comment}
        />
      </TableCell>
      <TableCell sx={cell}><ConfirmPill backfilled={period.backfilled} confirmed={period.status === "CONFIRMED"} happened={period.happened} late={period.late} /></TableCell>
    </TableRow>
  );
});
