import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { useQuery } from "@tanstack/react-query";

import { formatDateVi } from "@/domain/formatters/format-date";
import { LegendRow } from "@/features/lcms/school-management/components/school-ui";
import { MonitorTrendChart } from "@/features/lcms/school-management/monitoring/monitor-charts";
import { formatCount } from "@/features/lcms/school-management/monitoring/monitor-model";
import { classScoreBoardQuery } from "@/features/lms/api/lms-class-score-board-query";
import { type ClassScoreBoard, percentOf } from "@/features/lms/api/lms-class-score-board-api";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const SHOWN = 10;

/** What one student handed in, from the class score board: how many pieces of work, the average, the last ten scores (0–1000). */
export function studentProgress(board: Pick<ClassScoreBoard, "attempts">, studentId: string) {
  const attempts = board.attempts
    .filter((attempt) => attempt.studentId === studentId && attempt.submittedAt)
    .sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""));
  const scored = attempts.flatMap((attempt) => {
    const percent = percentOf(attempt);
    return percent === null ? [] : [{ at: attempt.submittedAt ?? "", id: attempt.id, score: Math.round(percent * 10), title: attempt.topicName || attempt.assignmentTitle || attempt.quizTitle || "Bài tập" }];
  });
  return { lastAt: attempts.at(-1)?.submittedAt ?? null, recent: scored.slice(-SHOWN), works: new Set(attempts.map((attempt) => attempt.assignmentId)).size };
}

export function StudentProgress({ average, classId, studentId }: { average: number | null; classId: string; studentId: string }) {
  const query = useQuery({ ...classScoreBoardQuery(classId), enabled: Boolean(classId), meta: { silent: true } });
  if (!classId || query.isError) return null;
  if (!query.data) return <Skeleton aria-label="Đang tải kết quả học tập" height={230} role="status" variant="rounded" />;
  const { lastAt, recent, works } = studentProgress(query.data, studentId);
  return (
    <>
      <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        {([["điểm trung bình", formatCount(average)], ["bài đã nộp", formatCount(works)], ["nộp gần nhất", lastAt ? formatDateVi(lastAt).slice(0, 5) : "–"]] as const).map(([label, value]) => (
          <Box key={label}>
            <Box sx={{ fontVariantNumeric: "tabular-nums", typography: "h3" }}>{value}</Box>
            <Box sx={{ color: "text.secondary", ...t.type.note }}>{label}</Box>
          </Box>
        ))}
      </Box>
      {recent.length > 1 ? (
        <Box sx={{ display: "grid", gap: 1 }}>
          <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "space-between" }}>
            <Box sx={{ typography: "subtitle2" }}>{recent.length} lần nộp gần nhất</Box>
            <LegendRow items={[[t.monitor.good, "Điểm"], [t.monitor.mean, "Mức tốt (800)"]]} />
          </Box>
          <MonitorTrendChart
            domain={[0, 1000]}
            format={formatCount}
            height={168}
            label={`Điểm ${recent.length} lần nộp gần nhất`}
            points={recent.map((item) => ({ heading: item.title, label: formatDateVi(item.at).slice(0, 5), texts: { good: "800", score: formatCount(item.score) }, values: { good: 800, score: item.score } }))}
            series={[{ color: t.monitor.good, key: "score", label: "Điểm" }, { color: t.monitor.mean, dashed: true, kind: "line", key: "good", label: "Mức tốt" }]}
          />
        </Box>
      ) : null}
    </>
  );
}
