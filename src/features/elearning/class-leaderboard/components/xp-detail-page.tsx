import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import Box from "@mui/material/Box";
import { useQuery } from "@tanstack/react-query";
import { useContext, useState } from "react";

import { ErgEmptyState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { compareStudentNames } from "@/domain/school/student-name-order";
import { classLeaderboardKeys, loadClassRanks, loadLeaderboardClasses } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { StudentRankHistoryView } from "@/features/elearning/class-leaderboard/components/student-rank-history-dialog";
import { LmsTeacherShellContext } from "@/features/lms/components/lms-teacher-shell-context";

/** "Chi tiết XP" for teachers: pick a student, see what each XP change was and how it was calculated. */
export function TeacherXpDetailRoute() {
  const shell = useContext(LmsTeacherShellContext);
  const schoolId = shell?.selectedSchoolId ?? "";
  const [pickedClass, setPickedClass] = useState("");
  const [pickedStudent, setPickedStudent] = useState("");
  const allClasses = useQuery({ queryKey: classLeaderboardKeys.classes("lms", schoolId), queryFn: ({ signal }) => loadLeaderboardClasses("lms", signal) });
  const inSchool = schoolId && shell ? new Set(shell.classes.filter((item) => item.schoolId === schoolId).map((item) => item.id)) : null;
  const classes = (allClasses.data ?? []).filter((item) => !inSchool || inSchool.has(item.id));
  const classId = [pickedClass, shell?.selectedClass?.id].find((id) => classes.some((item) => item.id === id)) ?? classes[0]?.id ?? "";
  const members = useQuery({ enabled: Boolean(classId), queryKey: classLeaderboardKeys.ranks("lms", classId, schoolId), queryFn: ({ signal }) => loadClassRanks("lms", classId, signal) });
  const students = [...(members.data ?? [])].sort((a, b) => compareStudentNames(a.name ?? "", b.name ?? ""));
  const studentId = students.some((item) => item.studentId === pickedStudent) ? pickedStudent : "";
  return (
    <Box sx={{ pb: 3, pt: { md: 3, xs: 2 }, px: { md: 4, xs: 2 } }}>
      <ErgPageHeader title="Chi tiết XP" description="Từng lần học sinh được cộng hay bị trừ XP, kèm phép tính." />
      {allClasses.isPending ? <ErgSkeleton height={240} /> : !classId ? (
        <ErgEmptyState icon={<BoltRoundedIcon />} title="Chưa có lớp nào" description="Bạn chưa phụ trách lớp nào." />
      ) : (
        <Box sx={{ display: "grid", gap: 2 }}>
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 320px))" } }}>
            <ErgSelect label="Lớp" size="small" value={classId} onChange={(event) => setPickedClass(String(event.target.value))} options={classes.map((item) => ({ label: item.name || item.id, value: item.id }))} />
            <ErgSelect label="Học sinh" size="small" value={studentId} onChange={(event) => setPickedStudent(String(event.target.value))} options={students.map((item) => ({ label: item.name ?? "", value: item.studentId }))} />
          </Box>
          {studentId ? <StudentRankHistoryView key={studentId} portal="lms" classId={classId} studentId={studentId} /> : (
            <ErgEmptyState icon={<BoltRoundedIcon />} title={members.isError ? "Không tải được danh sách học sinh" : "Chọn một học sinh"} description="Lịch sử XP của học sinh sẽ hiện ở đây." />
          )}
        </Box>
      )}
    </Box>
  );
}
