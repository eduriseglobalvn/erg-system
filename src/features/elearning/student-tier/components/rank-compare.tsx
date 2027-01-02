import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { classLeaderboardKeys, loadStudentClassLeaderboard } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import type { MyRank } from "@/features/elearning/student-tier/api/student-tier-api";
import { masterBoardCount, tiersBeforeMaster } from "@/features/elearning/student-tier/components/master-rank-board-page";
import { cardSx } from "@/features/elearning/student-tier/components/tier-parts";
import { useMasterRankBoard } from "@/features/elearning/student-tier/components/use-student-tier";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type RankBoardView = "class" | "grade" | "master";

function CompareCard({ title, value, note, action, onOpen }: { title: string; value: string; note?: string; action: string; onOpen?: () => void }) {
  return (
    // On a phone the place sits beside its name, so the three take three short rows.
    <Box sx={{ alignContent: "start", alignItems: "baseline", columnGap: 1.5, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr) auto", md: "minmax(0, 1fr)" }, minWidth: 0, rowGap: 0.5 }}>
      <Typography variant="caption" sx={{ color: "text.secondary" }}>{title}</Typography>
      <Typography sx={{ fontVariantNumeric: "tabular-nums" }} variant="subtitle1">{value}</Typography>
      {note ? <Typography variant="caption" sx={{ color: "text.secondary", gridColumn: "1 / -1" }}>{note}</Typography> : null}
      {onOpen ? <ErgButton variant="text" size="small" trailingIcon={<ArrowForwardRoundedIcon />} onClick={onOpen} sx={{ gridColumn: "1 / -1", justifySelf: "start", px: 0 }}>{action}</ErgButton> : null}
    </Box>
  );
}

/** One row of three stats under the hero (design RankV2Home): where the student stands in the class, the school's grade and the system's Cao thủ. */
export function RankCompare({ accountId, classId, className, gradeLabel, me, onOpenView }: {
  accountId: string; classId?: string; className?: string; gradeLabel: string; me: MyRank; onOpenView?: (view: RankBoardView) => void;
}) {
  const klass = useQuery({
    queryKey: classLeaderboardKeys.student(accountId, classId ?? "", "COURSE", "CLASS"),
    queryFn: ({ signal }) => loadStudentClassLeaderboard(classId ?? "", "COURSE", "CLASS", signal),
    enabled: Boolean(classId),
  });
  const master = useMasterRankBoard(accountId);
  const masters = master.data ?? [];
  const viewer = masters.find((entry) => entry.isViewer);
  const isMaster = me.tierKey === "ct";
  const classMe = klass.data?.me;
  const left = tiersBeforeMaster(me.tierKey);
  return (
    <Box data-design="RankV2Home.compare" sx={{ ...cardSx, display: "grid", gap: { xs: 1.5, md: 2 }, gridTemplateColumns: { xs: "1fr", md: classId ? "repeat(3, 1fr)" : "repeat(2, 1fr)" }, py: 2, "& > * + *": { borderColor: t.color.divider, borderStyle: "solid", borderWidth: { xs: "1px 0 0", md: "0 0 0 1px" }, pl: { md: 3 }, pt: { xs: 1.5, md: 0 } } }}>
      {classId ? (
        <CompareCard
          title={`Trong lớp ${klass.data?.className || className || ""}`.trim()}
          value={classMe?.rank ? `#${classMe.rank} / ${classMe.size} bạn` : "—"}
          note="XP năm học này"
          action="Mở tab Thi đua lớp"
          onOpen={onOpenView && (() => onOpenView("class"))}
        />
      ) : null}
      <CompareCard
        title={`Trong ${gradeLabel} của trường`}
        value={me.gradeRank ? `#${me.gradeRank} / ${me.gradeSize} bạn` : "—"}
        note="Theo bậc, cấp rồi XP"
        action="Mở tab Bảng rank khối"
        onOpen={onOpenView && (() => onOpenView("grade"))}
      />
      <CompareCard
        title={`Toàn hệ thống ${gradeLabel}, bậc Cao thủ`}
        value={isMaster ? (viewer ? `#${viewer.rank} / ${masterBoardCount(masters).students} bạn` : "—") : "Chưa tới bậc Cao thủ"}
        note={isMaster ? undefined : `Bạn còn ${left.length + 1} bậc nữa tới Cao thủ · đang có ${masterBoardCount(masters).students} bạn ${gradeLabel}`}
        action="Mở tab Toàn hệ thống"
        onOpen={onOpenView && (() => onOpenView("master"))}
      />
    </Box>
  );
}
