import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import Box from "@mui/material/Box";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { compareStudentNames } from "@/domain/school/student-name-order";
import { classLeaderboardKeys, loadClassRanks } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { StudentRankHistoryView } from "@/features/elearning/class-leaderboard/components/student-rank-history-dialog";

/** "Chi tiết XP" tab of the teacher's Thi đua page: pick a student, see what each XP change was and how it was calculated. */
export function ClassXpDetail({ classId, schoolId }: { classId: string; schoolId: string }) {
  const [picked, setPicked] = useState("");
  const members = useQuery({ queryKey: classLeaderboardKeys.ranks("lms", classId, schoolId), queryFn: ({ signal }) => loadClassRanks("lms", classId, signal) });
  const students = [...(members.data ?? [])].sort((a, b) => compareStudentNames(a.name ?? "", b.name ?? ""));
  const studentId = students.some((item) => item.studentId === picked) ? picked : "";
  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <ErgSelect label="Học sinh" size="small" sx={{ maxWidth: 320, width: "100%" }} value={studentId} onChange={(event) => setPicked(String(event.target.value))} options={students.map((item) => ({ label: item.name ?? "", value: item.studentId }))} />
      {studentId ? <StudentRankHistoryView key={studentId} portal="lms" classId={classId} studentId={studentId} /> : (
        <ErgEmptyState icon={<BoltRoundedIcon />} title={members.isError ? "Không tải được danh sách học sinh" : "Chọn một học sinh"} description="Từng lần được cộng hay bị trừ XP sẽ hiện ở đây, kèm phép tính." />
      )}
    </Box>
  );
}
