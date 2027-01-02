import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { Pill, ProgressBar, SubjectIcon, boardCardSx } from "@/features/elearning/student-dashboard/components/student-assignment-parts";
import { Ring, type BoardAverage } from "@/features/elearning/student-dashboard/components/student-assignment-submitted";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { countedScore10, scoreBand, subjectAverages, submittedStats } from "@/features/elearning/student-dashboard/utils/assignment-board";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const BAR = { error: t.color.warning, ok: t.color.success, primary: t.color.primary } as const;

/** The average as a ring, with the best score and the hand-ins on time beside it. */
export function ScoreSummary({ average, items }: { average: BoardAverage; items: StudentDashboardAssignment[] }) {
  const s = submittedStats(items);
  const avg = average ?? s;
  if (!s.count) return null;
  return (
    <Box data-design="score-summary" sx={{ ...boardCardSx, alignItems: "center", display: "flex", gap: 2, p: { md: 2.5, xs: 2 } }}>
      <Ring label={avg.averageTen} size={88} value={Number(avg.averageTen.replace(",", "."))} />
      <Box sx={{ minWidth: 0 }}>
        <Typography component="h2" variant="subtitle1">Điểm trung bình</Typography>
        <Typography color="textSecondary" component="p" variant="caption">{`${avg.count} bài · luyện tập lấy điểm cao nhất`}</Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 1 }}>
          {s.best ? <Pill tone="ok">{`Cao nhất ${countedScore10(s.best)}`}</Pill> : null}
          {s.onTime ? <Pill tone="info">{`Đúng hạn ${s.onTime.done}/${s.onTime.total} bài`}</Pill> : null}
        </Box>
      </Box>
    </Box>
  );
}

/** The average of each subject, best first; left out while only one subject has a score. */
export function SubjectAverages({ items, partial }: { items: StudentDashboardAssignment[]; /** More hand-ins exist than the loaded page. */ partial: boolean }) {
  const subjects = subjectAverages(items);
  if (subjects.length < 2) return null;
  return (
    <Box aria-labelledby="score-subjects" component="section" sx={{ ...boardCardSx, p: { md: 2.5, xs: 2 } }}>
      <Typography component="h2" id="score-subjects" variant="subtitle1">Theo môn</Typography>
      {partial ? <Typography color="textSecondary" component="p" variant="caption">Tính trên các bài đang hiện bên dưới</Typography> : null}
      <Box sx={{ display: "grid", gap: 1.5, mt: 1.5 }}>
        {subjects.map((subject) => (
          <Box key={subject.label} sx={{ alignItems: "center", display: "grid", gap: 1.25, gridTemplateColumns: "32px minmax(0, 96px) minmax(0, 1fr) 36px" }}>
            <SubjectIcon assignment={subject.sample} />
            <Typography noWrap title={subject.label} variant="body2">{subject.label}</Typography>
            <ProgressBar color={BAR[scoreBand(subject.ten, 10)]} label={`Điểm trung bình ${subject.label}`} percent={subject.ten * 10} />
            <Typography sx={{ fontVariantNumeric: "tabular-nums", textAlign: "right" }} variant="subtitle2">{subject.averageTen}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
