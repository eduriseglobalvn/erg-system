import { lazy, Suspense } from "react";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";

import { ErgChartInsight } from "@/components/erg-mui/charts/erg-chart-card";
import { boardCardSx } from "@/features/elearning/student-dashboard/components/student-assignment-parts";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { scoreTrend } from "@/features/elearning/student-dashboard/utils/score-trend";

const ScoreTrendChart = lazy(() => import("./student-score-trend-chart").then((module) => ({ default: module.ScoreTrendChart })));

/** "Tiến bộ của em" on Điểm số: how the scores moved hand-in by hand-in, and one sentence saying which way. */
export function StudentScoreTrend({ items, mobile, partial }: { items: StudentDashboardAssignment[]; mobile: boolean; /** More hand-ins exist than the loaded page. */ partial: boolean }) {
  const trend = scoreTrend(items);
  if (!trend) return null;
  const height = mobile ? 200 : 260;
  const first = trend.points[0];
  const last = trend.points[trend.points.length - 1];
  const summary = `Điểm ${trend.points.length} bài đã nộp từ ${first.day} đến ${last.day}: bài đầu ${first.score}, bài gần nhất ${last.score}, trung bình ${trend.averageLabel} trên thang 10.`;
  return (
    <Box component="section" data-design="score-trend" sx={{ ...boardCardSx, p: mobile ? 2 : 2.5 }}>
      <Box sx={{ alignItems: "flex-start", display: "flex", flexDirection: mobile ? "column" : "row", gap: mobile ? 1 : 3, justifyContent: "space-between", mb: 1.5 }}>
        <Box>
          <Typography component="h2" variant="subtitle1">Tiến bộ của em</Typography>
          <Typography color="textSecondary" variant="caption">
            {`${partial ? `${trend.points.length} bài gần nhất` : `${trend.points.length} bài đã nộp`}, bài cũ bên trái, bài mới bên phải · thang 10`}
          </Typography>
        </Box>
        <ErgChartInsight direction={trend.direction} primary={trend.primary} secondary={trend.secondary} />
      </Box>
      <Suspense fallback={<Skeleton height={height} variant="rounded" />}>
        <ScoreTrendChart height={height} summary={summary} trend={trend} />
      </Suspense>
    </Box>
  );
}
