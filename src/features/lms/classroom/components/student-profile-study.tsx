import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { DEFAULT_MENTOR_NOTE, NO_ASSIGNMENT_LABEL, NO_ATTEMPT_LABEL, NO_UPDATE_LABEL, type ClassroomStudent } from "@/domain/school/classroom-types";

/** Only what there is data for: a student who has done nothing gets one line. */
export function StudentProfileStudy({ enrollmentActions, statusControl, student }: {
  enrollmentActions?: ReactNode;
  statusControl?: ReactNode;
  student: ClassroomStudent;
}) {
  const { averageScore, completedAssignments, streakDays } = student;
  const figures = [
    student.hasProgressData === false ? null : ["Tiến độ", `${student.progressRate}%`],
    completedAssignments || averageScore ? ["Điểm TB", `${averageScore}`] : null,
    completedAssignments ? ["Hoàn thành", `${completedAssignments} bài`] : null,
    streakDays ? ["Streak", `${streakDays} ngày`] : null,
  ].filter((figure) => figure !== null);
  const rows = [
    student.currentAssignment === NO_ASSIGNMENT_LABEL ? null : ["Bài đang học", student.currentAssignment],
    student.currentStage === NO_ATTEMPT_LABEL ? null : ["Chặng hiện tại", student.currentStage],
  ].filter((row) => row !== null);

  return (
    <Stack spacing={2}>
      {figures.length ? (
        <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: "repeat(auto-fit, minmax(112px, 1fr))" }}>
          {figures.map(([label, value]) => (
            <Box key={label} sx={{ border: 1, borderColor: "divider", borderRadius: 1, px: 1.25, py: 1 }}>
              <Typography color="text.secondary" sx={{ display: "block" }} variant="caption">{label}</Typography>
              <Typography component="p" variant="h6">{value}</Typography>
            </Box>
          ))}
        </Box>
      ) : null}
      {rows.map(([label, value]) => (
        <Box key={label}>
          <Typography color="text.secondary" variant="caption">{label}</Typography>
          <Typography sx={{ overflowWrap: "anywhere" }} variant="body2">{value}</Typography>
        </Box>
      ))}
      {figures.length || rows.length ? null : <Typography color="text.secondary" variant="body2">Em chưa làm bài nào.</Typography>}
      {statusControl}
      {student.mentorNote && student.mentorNote !== DEFAULT_MENTOR_NOTE ? (
        <Box sx={{ bgcolor: "action.hover", borderRadius: 1, px: 1.25, py: 1 }}>
          <Typography color="text.secondary" variant="caption">Gợi ý cho giáo viên</Typography>
          <Typography variant="body2">{student.mentorNote}</Typography>
        </Box>
      ) : null}
      {/* Last and away from the everyday buttons; the report renders nothing for a student awaiting approval. */}
      {enrollmentActions ? <Box sx={{ pt: 1, "&:empty": { display: "none" } }}>{enrollmentActions}</Box> : null}
      {student.lastActivity && student.lastActivity !== NO_UPDATE_LABEL ? (
        // lastActivity is the profile's updatedAt, not a sign-in.
        <Typography color="text.secondary" variant="caption">Hồ sơ cập nhật {student.lastActivity}</Typography>
      ) : null}
    </Stack>
  );
}
