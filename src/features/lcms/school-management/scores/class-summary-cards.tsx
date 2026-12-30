import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { useQuery } from "@tanstack/react-query";

import { LegendRow, SchoolPanel, SchoolPanelRow } from "@/features/lcms/school-management/components/school-ui";
import { MonitorTrendChart } from "@/features/lcms/school-management/monitoring/monitor-charts";
import { formatCount } from "@/features/lcms/school-management/monitoring/monitor-model";
import { classSummary, GOOD_SCORE, WEAK_SCORE } from "@/features/lcms/school-management/scores/class-summary-model";
import { classScoreBoardQuery } from "@/features/lms/api/lms-class-score-board-query";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const THIRD = "1 1 min(320px, 100%)";

/** Figures of the class over its score sheet; the sheet itself reports a failed load. */
export function ClassSummaryCards({ classId, className }: { classId: string; className: string }) {
  const { data, isError } = useQuery({ ...classScoreBoardQuery(classId), meta: { silent: true } });
  if (isError) return null;
  if (!data) return <Skeleton aria-label="Đang tải số liệu lớp" height={280} role="status" variant="rounded" />;
  const summary = classSummary(data);
  if (summary.average === null) return null;
  const most = Math.max(1, ...summary.bins.map((bin) => bin.count));
  return (
    <SchoolPanelRow>
      <SchoolPanel action={<Box sx={{ color: "text.secondary", ...t.type.small }}>{data.students.length} học sinh · bài Luyện tập</Box>} grow={THIRD} title={`Lớp ${className}`}>
        <Box sx={{ columnGap: 1.5, display: "grid", gridTemplateColumns: "1fr 1fr", rowGap: 2.25 }}>
          {([["Điểm trung bình", summary.average], [`Em đạt từ ${GOOD_SCORE}`, summary.good], [`Em dưới ${WEAK_SCORE}`, summary.weak], ["Bài còn thiếu", summary.missing]] as const).map(([label, value]) => (
            <Box key={label}>
              <Box sx={{ fontVariantNumeric: "tabular-nums", ...t.type.stat }}>{formatCount(value)}</Box>
              <Box sx={{ color: "text.secondary", ...t.type.small }}>{label}</Box>
            </Box>
          ))}
        </Box>
        {summary.weakest ? <Box sx={{ borderTop: 1, borderColor: t.color.divider, color: "text.secondary", mt: "auto", pt: 1.75, ...t.type.small }}>Yếu nhất: {summary.weakest.title}, {formatCount(summary.weakest.average)}</Box> : null}
      </SchoolPanel>
      {summary.topics.length > 1 ? (
        <SchoolPanel grow={THIRD} title="Điểm trung bình qua từng chủ đề">
          <MonitorTrendChart
            domain={[0, 1000]}
            format={formatCount}
            height={210}
            label="Điểm trung bình của lớp theo chủ đề"
            points={summary.topics.map((topic) => ({ heading: topic.title, label: topic.label, texts: { score: formatCount(topic.average) }, values: { score: topic.average } }))}
            series={[{ color: t.monitor.good, key: "score", label: "Trung bình lớp" }]}
          />
        </SchoolPanel>
      ) : null}
      <SchoolPanel action={<LegendRow items={[[t.monitor.good, `Từ ${GOOD_SCORE}`], [t.monitor.pass, `${WEAK_SCORE}–${GOOD_SCORE - 1}`], [t.monitor.weak, `Dưới ${WEAK_SCORE}`]]} />} grow={THIRD} title="Phân bố điểm trong lớp">
        <Box aria-label="Số học sinh theo mức điểm" component="ol" sx={{ alignItems: "flex-end", display: "flex", flex: 1, gap: 0.75, listStyle: "none", m: 0, minHeight: 210, p: 0 }}>
          {summary.bins.map((bin) => (
            <Box component="li" key={bin.from} sx={{ alignItems: "center", display: "flex", flex: "1 1 0", flexDirection: "column", height: "100%", justifyContent: "flex-end", minWidth: 0 }}>
              <Box sx={{ color: bin.count ? "text.primary" : "text.secondary", mb: 0.5, ...t.type.smallStrong }}>{bin.count}</Box>
              <Box aria-hidden sx={{ bgcolor: bin.from >= GOOD_SCORE ? t.monitor.good : bin.from < WEAK_SCORE ? t.monitor.weak : t.monitor.pass, borderRadius: "4px 4px 0 0", height: `${(bin.count / most) * 150}px`, maxWidth: 34, minHeight: 2, width: "100%" }} />
              <Box sx={{ borderTop: 1, borderColor: t.color.border, color: "text.secondary", pt: 0.75, textAlign: "center", whiteSpace: "nowrap", width: "100%", ...t.type.micro }}>{bin.label}</Box>
            </Box>
          ))}
        </Box>
      </SchoolPanel>
    </SchoolPanelRow>
  );
}
