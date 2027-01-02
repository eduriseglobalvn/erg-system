import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { type ReactNode, useState } from "react";

import { panelTableSx, QualityChip, SchoolPager, SchoolPanel, Segments } from "@/features/lcms/school-management/components/school-ui";
import { usePage } from "@/features/lcms/school-management/components/use-page";
import { changeColor } from "@/features/lcms/school-management/monitoring/monitor-kpis";
import { attendanceRate, averageScore, change, didRate, formatCount, formatPercent, formatPercent1, goodRate, lastWeek, lessonLogRate, quality, qualityLevel, qualityTrend } from "@/features/lcms/school-management/monitoring/monitor-model";
import type { MonitorView } from "@/features/lcms/school-management/monitoring/monitor-view";
import { QualityTrend } from "@/features/lcms/school-management/monitoring/quality-trend";
import type { MonitorUnit } from "@/features/lcms/school-management/monitoring/training-monitor-api";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** Below this share of lesson logs on time the figure is written in red. */
const FEW_LOGS = 85;

/** A row's name that opens what the row is about. */
export function MonitorNameButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <ButtonBase onClick={onClick} sx={{ borderRadius: `${t.radius.xs}px`, textAlign: "left", typography: "subtitle2", "&:hover": { color: "primary.main" }, "&:focus-visible": { boxShadow: t.shadow.focus } }}>
      {children}
    </ButtonBase>
  );
}

export const schoolFacts = (unit: Pick<MonitorUnit, "classCount" | "district" | "studentCount">) =>
  [unit.district, `${formatCount(unit.classCount)} lớp`, `${formatCount(unit.studentCount)} học sinh`].filter(Boolean).join(" · ");

type Order = "best" | "busiest" | "worst";

/** Schools by teaching quality; the ones without figures always come last. */
export function MonitorRankingPanel({ view }: { view: MonitorView }) {
  const [order, setOrder] = useState<Order>("best");
  const key = (unit: MonitorUnit) => (order === "busiest" ? didRate(lastWeek(unit)) : quality(lastWeek(unit)));
  const sorted = [...view.allSchools].sort((a, b) => {
    const [x, y] = [key(a), key(b)];
    if (x === null || y === null) return Number(x === null) - Number(y === null);
    return order === "worst" ? x - y : y - x;
  });
  const page = usePage(sorted, 10, order);

  return (
    <SchoolPanel action={<Segments label="Sắp xếp" onChange={setOrder} options={[["best", "Cao nhất"], ["worst", "Thấp nhất"], ["busiest", "Làm bài nhiều"]]} value={order} />} title="Trường nào đang dạy tốt">
      <TableContainer>
        <Table aria-label="Chất lượng dạy học theo trường" sx={{ ...panelTableSx, minWidth: 900 }}>
          <TableHead>
            <TableRow>
              <TableCell>Trường</TableCell>
              <TableCell align="right">Chất lượng</TableCell>
              <TableCell>Đánh giá</TableCell>
              <TableCell>Xu hướng {view.weekCount} tuần</TableCell>
              <TableCell align="right">Làm bài</TableCell>
              <TableCell align="right">Điểm tốt</TableCell>
              <TableCell align="right">Điểm TB</TableCell>
              <TableCell align="right">Sổ đầu bài</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {page.items.map((unit) => {
              const week = lastWeek(unit);
              const trend = qualityTrend(unit.weeks.slice(-view.weekCount));
              const now = quality(week);
              const step = change(now, trend.find((value) => value !== null) ?? null, true);
              const logs = lessonLogRate(week);
              const fewLogs = logs !== null && logs < FEW_LOGS;
              return (
                <TableRow hover key={unit.id}>
                  <TableCell>
                    <MonitorNameButton onClick={() => view.selectSchool(unit.id)}>{unit.name}</MonitorNameButton>
                    <Box sx={{ color: "text.secondary", ...t.type.note }}>{schoolFacts(unit)}</Box>
                  </TableCell>
                  <TableCell align="right" sx={{ typography: "h4" }}>{formatCount(now)}</TableCell>
                  <TableCell><QualityChip level={qualityLevel(now)} /></TableCell>
                  <TableCell>
                    <Box sx={{ alignItems: "center", display: "flex", gap: 1.25 }}>
                      <QualityTrend level={qualityLevel(now)} values={trend} />
                      {step ? <Box component="span" sx={{ color: changeColor(step), whiteSpace: "nowrap", ...t.type.smallStrong }}>{step.text}</Box> : null}
                    </Box>
                  </TableCell>
                  <TableCell align="right">{formatPercent(didRate(week))}</TableCell>
                  <TableCell align="right">{formatPercent(goodRate(week))}</TableCell>
                  <TableCell align="right">{formatCount(averageScore(week))}</TableCell>
                  <TableCell align="right" sx={fewLogs ? { color: "error.dark", fontWeight: "fontWeightMedium" } : undefined}>{formatPercent(logs)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      <SchoolPager page={page} />
    </SchoolPanel>
  );
}

/** The chosen school against the mean of every school, on the five figures that make up its quality. */
export function MonitorVersusPanel({ view }: { view: MonitorView }) {
  const all = view.allWeeks[view.allWeeks.length - 1];
  const rows = [
    { format: formatCount, label: "Điểm chất lượng", rate: quality },
    { format: formatPercent, label: "Làm bài", rate: didRate },
    { format: formatPercent, label: "Điểm tốt", rate: goodRate },
    { format: formatPercent1, label: "Đi học", rate: attendanceRate },
    { format: formatPercent, label: "Ghi sổ đầu bài đúng hạn", rate: lessonLogRate },
  ];
  return (
    <SchoolPanel title={`So với trung bình ${view.allSchools.length} trường`}>
      <Box sx={{ columnGap: 3.5, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(170px, 100%), 1fr))", rowGap: 2.25 }}>
        {rows.map(({ format, label, rate }) => {
          const [own, mean] = [rate(view.week), rate(all)];
          const step = change(own, mean, true);
          return (
            <Box key={label} sx={{ display: "grid", gap: 1 }}>
              <Box sx={{ alignItems: "baseline", display: "flex", gap: 1, justifyContent: "space-between" }}>
                <Box component="span" sx={{ color: "text.secondary", ...t.type.small }}>{label}</Box>
                {step ? <Box component="span" sx={{ color: changeColor(step), ...t.type.smallStrong }}>{step.text}</Box> : null}
              </Box>
              <Box sx={{ fontVariantNumeric: "tabular-nums", ...t.type.stat }}>{format(own)}</Box>
              <Box aria-hidden sx={{ bgcolor: t.color.divider, borderRadius: `${t.radius.chip}px`, height: 8, position: "relative" }}>
                <Box sx={{ bgcolor: "primary.main", borderRadius: "inherit", height: "100%", width: `${own ?? 0}%` }} />
                {mean === null ? null : <Box sx={{ bgcolor: t.monitor.mean, bottom: -4, left: `${mean}%`, position: "absolute", top: -4, width: 2 }} title={`Trung bình các trường: ${format(mean)}`} />}
              </Box>
            </Box>
          );
        })}
      </Box>
    </SchoolPanel>
  );
}
