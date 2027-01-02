import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { ErgCard, ErgPersonAvatar, ergCardRowSx } from "@/components/erg-mui/erg-card-parts";
import { ErgEmptyState, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { compareStudentNames } from "@/domain/school/student-name-order";
import { classLeaderboardKeys, loadClassRanks } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { StudentRankHistoryView } from "@/features/elearning/class-leaderboard/components/student-rank-history-dialog";
import { formatLpDelta, rankNameOf } from "@/features/elearning/student-tier/tier-format";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** "Chi tiết XP" tab of the teacher's Thi đua page: pick a student, see what each XP change was and how it was calculated. */
export function ClassXpDetail({ classId, schoolId }: { classId: string; schoolId: string }) {
  const [picked, setPicked] = useState("");
  const wide = useMediaQuery(useTheme().breakpoints.up("md"));
  const members = useQuery({ queryKey: classLeaderboardKeys.ranks("lms", classId, schoolId), queryFn: ({ signal }) => loadClassRanks("lms", classId, signal) });
  const students = [...(members.data ?? [])].sort((a, b) => compareStudentNames(a.name ?? "", b.name ?? ""));
  const studentId = students.some((item) => item.studentId === picked) ? picked : "";
  const detail = studentId ? <StudentRankHistoryView key={studentId} portal="lms" classId={classId} studentId={studentId} /> : (
    <ErgEmptyState icon={<BoltRoundedIcon />} title={members.isError ? "Không tải được danh sách học sinh" : "Chọn một học sinh"} description="Từng lần được cộng hay bị trừ XP sẽ hiện ở đây, kèm phép tính." />
  );
  if (!wide) {
    return (
      <Box sx={{ display: "grid", gap: 2 }}>
        <ErgSelect label="Học sinh" size="small" sx={{ width: "100%" }} value={studentId} onChange={(event) => setPicked(String(event.target.value))} options={students.map((item) => ({ label: item.name ?? "", value: item.studentId }))} />
        {detail}
      </Box>
    );
  }
  return (
    <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: "320px minmax(0, 1fr)" }}>
      <ErgCard flush hint="XP cộng dồn trong năm học này" title={`${students.length} học sinh`}>
        <Box aria-label="Học sinh" role="group" sx={{ maxHeight: "calc(100vh - 340px)", minHeight: 320, overflowY: "auto" }}>
          {students.map((item) => {
            const on = item.studentId === studentId;
            return (
              <ButtonBase aria-pressed={on} key={item.studentId} onClick={() => setPicked(item.studentId)} sx={{ ...ergCardRowSx, bgcolor: on ? t.color.primarySoft : "transparent", py: 1, textAlign: "left", width: "100%", "&:hover": { bgcolor: on ? t.color.primarySoft : "action.hover" } }}>
                <ErgPersonAvatar name={item.name ?? ""} size={32} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography noWrap variant="subtitle2">{item.name}</Typography>
                  <Typography color="text.secondary" component="p" noWrap variant="caption">{rankNameOf(item) ?? "Chưa xếp bậc"}</Typography>
                </Box>
                {item.weekXp ? <ErgStatusChip dot={false} label={formatLpDelta(item.weekXp)} tone={item.weekXp > 0 ? "success" : "error"} /> : null}
              </ButtonBase>
            );
          })}
        </Box>
      </ErgCard>
      {detail}
    </Box>
  );
}
