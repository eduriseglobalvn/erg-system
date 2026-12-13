import Alert from "@mui/material/Alert";
import Link from "@mui/material/Link";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { ErgEmptyState, ErgErrorState, ErgLoadingSkeleton, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { formatDateTimeVi, formatDateVi } from "@/domain/formatters/format-date";
import { classActivityKey, loadClassActivity, type ClassActivity, type ClassActivityRow } from "@/features/lms/api/lms-class-activity-api";
import { scoreText } from "@/features/lms/api/lms-class-score-board-api";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

import { studentName } from "./class-score-sheet-model";

const containerSx = { border: 1, borderColor: "divider", borderRadius: `${ergEnterpriseTokens.radius.card}px`, bgcolor: "background.paper", maxHeight: "60vh" } as const;
const stickySx = { position: "sticky", left: 0, bgcolor: "background.paper", zIndex: 1, minWidth: { sm: 180, xs: 128 } } as const;

const durationText = (seconds?: number | null) => {
  if (seconds === null || seconds === undefined) return "–";
  return seconds < 60 ? `${Math.max(1, Math.round(seconds))} giây` : `${Math.max(1, Math.round(seconds / 60))} phút`;
};
const plus = (value?: number | null) => (value ? `+${value}` : "–");
const titleOf = (row: ClassActivityRow) => `${row.title || "Bài tập"}${row.part ? ` – phần ${row.part}` : ""}`;

/** Hand-ins newest first (the server's order); the student column only when the list mixes students. */
export function ActivityTimeline({ rows, names }: { rows: ClassActivityRow[]; names?: Map<string, string> }) {
  if (!rows.length) return <ErgEmptyState title="Chưa có lượt làm nào" description="Lượt làm bài giao và tự ôn sẽ hiện ở đây." />;
  return (
    <TableContainer sx={containerSx}>
      <Table stickyHeader size="small" aria-label="Lượt làm bài và tự ôn">
        <TableHead>
          <TableRow>
            {names ? <TableCell sx={{ ...stickySx, zIndex: 3 }}>Học sinh</TableCell> : null}
            <TableCell>Loại</TableCell>
            <TableCell>Bài</TableCell>
            <TableCell>Lần</TableCell>
            <TableCell align="right">Điểm</TableCell>
            <TableCell align="right">%</TableCell>
            <TableCell align="right">Thời gian làm</TableCell>
            <TableCell align="right">XP</TableCell>
            <TableCell align="right">Xu</TableCell>
            <TableCell>Nộp lúc</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.attemptId} hover>
              {names ? <TableCell component="th" scope="row" sx={stickySx}>{names.get(row.studentId) ?? "Học sinh"}</TableCell> : null}
              <TableCell>
                {row.kind === "PRACTICE" ? <ErgStatusChip size="small" tone="success" label="Tự ôn" /> : <ErgStatusChip size="small" tone="info" label="Bài giao" />}
              </TableCell>
              <TableCell>{titleOf(row)}</TableCell>
              <TableCell sx={{ whiteSpace: "nowrap" }}>Lần {row.attemptNumber}</TableCell>
              <TableCell align="right">{scoreText(row.score)}{row.maxScore === null || row.maxScore === undefined ? "" : ` / ${scoreText(row.maxScore)}`}</TableCell>
              <TableCell align="right">{row.percent === null || row.percent === undefined ? "–" : `${scoreText(row.percent)}%`}</TableCell>
              <TableCell align="right">{durationText(row.durationSeconds)}</TableCell>
              <TableCell align="right">{plus(row.xp)}</TableCell>
              <TableCell align="right">{row.coins ? `+${row.coins} xu` : "–"}</TableCell>
              <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDateTimeVi(row.submittedAt) || "–"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

/** Per-student totals; clicking a name shows only that student's hand-ins below. */
export function ClassActivityView({ activity }: { activity: ClassActivity }) {
  const [studentId, setStudentId] = useState("");
  const names = new Map(activity.students.map((student) => [student.id, studentName(student)]));
  const rows = studentId ? activity.rows.filter((row) => row.studentId === studentId) : activity.rows;
  return (
    <Stack spacing={2} sx={{ minWidth: 0 }}>
      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        Từ {formatDateVi(activity.from)} đến {formatDateVi(activity.to)}. XP là điểm hạng của năm học, xu là số xu hiện có.
      </Typography>
      {activity.truncated ? <Alert severity="warning">Lớp có quá nhiều lượt làm, chỉ hiện các lượt gần đây nhất.</Alert> : null}
      <TableContainer sx={containerSx}>
        <Table stickyHeader size="small" aria-label="Hoạt động theo học sinh">
          <TableHead>
            <TableRow>
              <TableCell sx={{ ...stickySx, zIndex: 3 }}>Học sinh</TableCell>
              <TableCell>Mã</TableCell>
              <TableCell align="right">Lượt bài giao</TableCell>
              <TableCell align="right">Lượt tự ôn</TableCell>
              <TableCell align="right">XP năm học</TableCell>
              <TableCell align="right">Xu</TableCell>
              <TableCell>Hoạt động gần nhất</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {activity.students.map((student) => (
              <TableRow key={student.id} hover selected={student.id === studentId}>
                <TableCell component="th" scope="row" sx={stickySx}>
                  <Link component="button" type="button" underline="hover" sx={{ textAlign: "left" }} onClick={() => setStudentId(student.id === studentId ? "" : student.id)}>
                    {studentName(student)}
                  </Link>
                </TableCell>
                <TableCell>{student.studentCode || "–"}</TableCell>
                <TableCell align="right">{student.assignmentAttempts}</TableCell>
                <TableCell align="right">{student.practiceAttempts}</TableCell>
                <TableCell align="right">{student.seasonXp}</TableCell>
                <TableCell align="right">{student.coins}</TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDateTimeVi(student.lastActiveAt) || "–"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <TextField select size="small" label="Lượt làm của" value={studentId} onChange={(event) => setStudentId(event.target.value)} sx={{ maxWidth: 320 }} slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}>
        <MenuItem value="">Tất cả học sinh</MenuItem>
        {activity.students.map((student) => <MenuItem key={student.id} value={student.id}>{studentName(student)}</MenuItem>)}
      </TextField>
      <ActivityTimeline rows={rows} names={studentId ? undefined : names} />
    </Stack>
  );
}

/** "Hoạt động" tab of the score board: what each student handed in over the last 60 days, with XP and coins. */
export function ClassActivityBoard({ classId }: { classId: string }) {
  const query = useQuery({
    queryFn: ({ signal }) => loadClassActivity(classId, signal),
    queryKey: classActivityKey(classId),
  });
  if (query.isPending) return <ErgLoadingSkeleton rows={6} />;
  if (query.isError) return <ErgErrorState title="Không tải được hoạt động của lớp" description="Kiểm tra kết nối rồi thử lại." />;
  return <ClassActivityView activity={query.data} />;
}
