import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";

import { ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { ErgRankEmblem } from "@/components/erg-mui/erg-tier";
import { formatDateVi } from "@/domain/formatters/format-date";
import { tierLabel } from "@/domain/student-tier/tiers";
import { classLeaderboardKeys, loadStudentRankHistory } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { moveLabel } from "@/features/elearning/class-leaderboard/class-rank-model";
import { RankHistoryCard } from "@/features/elearning/student-tier/components/rank-history";
import { cardSx } from "@/features/elearning/student-tier/components/tier-parts";
import { asTier, emblemOf } from "@/features/elearning/student-tier/tier-format";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** BUG-099: one student's whole season — every XP gain and loss with its calculation, and every move up or down. */
export function StudentRankHistoryView({ portal, classId, studentId }: { portal: GraphQlPortal; classId: string; studentId: string }) {
  const history = useQuery({
    enabled: Boolean(studentId),
    queryKey: classLeaderboardKeys.history(portal, classId, studentId),
    queryFn: ({ signal }) => loadStudentRankHistory(portal, classId, studentId, signal),
  });
  const data = history.data;
  const tier = asTier(data?.tierKey);
  const emblem = emblemOf(data?.tierKey);
  if (history.isPending) return <ErgSkeleton height={240} />;
  if (history.isError || !data) return <Typography sx={{ color: "text.secondary" }}>Không tải được lịch sử của học sinh này.</Typography>;
  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Box sx={{ ...cardSx, alignItems: "center", display: "flex", gap: 1.5 }}>
        {emblem ? <ErgRankEmblem tier={emblem} size={40} /> : null}
        <Box>
          <Typography variant="subtitle1" sx={{ color: tier ? t.tierTitle[tier] : "text.secondary" }}>{tier ? tierLabel(tier, data.division) : "Chưa xếp bậc"}</Typography>
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            {data.placementRemaining > 0
              ? `Đang đấu xếp hạng: còn ${data.placementRemaining} / 5 bài, đã thắng ${data.placementWins}`
              : `${data.lp} XP trong cấp`}{` · ${data.season.label}`}
          </Typography>
        </Box>
      </Box>
      <Box component="section" aria-label="Lên và tụt cấp" sx={cardSx}>
        <Typography variant="h6" sx={{ mb: 1 }}>Lên và tụt cấp</Typography>
        {data.moves.length ? (
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
            {data.moves.map((move) => (
              <Box component="li" key={move.id} sx={{ borderTop: 1, borderColor: t.color.divider, display: "flex", gap: 1.5, justifyContent: "space-between", py: 1 }}>
                <Typography variant="body2" sx={{ color: move.kind === "DEMOTED" ? t.color.danger : t.color.success }}>{moveLabel(move)}</Typography>
                <Typography variant="caption" sx={{ color: "text.secondary" }}>{formatDateVi(move.at)}</Typography>
              </Box>
            ))}
          </Box>
        ) : <Typography variant="body2" sx={{ color: "text.secondary" }}>Chưa lên hay tụt cấp lần nào trong mùa này.</Typography>}
      </Box>
      <RankHistoryCard changes={data.changes} />
    </Box>
  );
}

type Props = { portal: GraphQlPortal; classId: string; student: { studentId: string; name: string } | null; onClose: () => void };

export function StudentRankHistoryDialog({ portal, classId, student, onClose }: Props) {
  return (
    <ErgDialog
      maxWidth="md"
      onClose={onClose}
      open={Boolean(student)}
      title={student ? `Lịch sử xếp hạng · ${student.name}` : ""}
      actions={<Button variant="text" onClick={onClose}>Đóng</Button>}
    >
      {student ? <StudentRankHistoryView portal={portal} classId={classId} studentId={student.studentId} /> : null}
    </ErgDialog>
  );
}
