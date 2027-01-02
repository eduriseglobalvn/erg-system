import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

import { ErgPersonAvatar } from "@/components/erg-mui/erg-card-parts";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgTable } from "@/components/erg-mui/erg-table";
import { letterGradeFromScore } from "@/domain/quiz/letter-grade";
import { QuestionMarksStrip } from "@/features/lms/components/assignment-progress-marks";
import { scoreLabel } from "@/features/lms/components/assignment-progress-mobile/progress-student-row";
import type { AnswerReview } from "@/features/lms/components/live-progress/live-answer-review";
import { fastAnswerNote, integrityNote, presenceCopy, progressStatusCopy, type StudentProgressRow } from "@/features/lms/components/live-progress/progress-row";
import { ReviewChip } from "@/features/lms/components/live-progress/review-chip";
import type { ClassWrong } from "@/features/lms/components/live-progress/student-progress-drawer";

export function ProgressStatusBadge({ row }: { row: Pick<StudentProgressRow, "presence" | "status"> }) {
  const { label, tone } = row.status === "inprogress" && row.presence
    ? presenceCopy[row.presence]
    : { label: progressStatusCopy[row.status], tone: row.status === "completed" ? "success" : row.status === "inprogress" ? "warning" : "neutral" } as const;
  return <ErgStatusChip dot={false} tone={tone} label={label} sx={{ flexShrink: 0 }} />;
}

/** Letter grade next to the score; nothing for rows without a score. */
export function LetterGradeChip({ row }: { row: Pick<StudentProgressRow, "score" | "scoreMax"> }) {
  const letter = letterGradeFromScore(row.score, row.scoreMax);
  if (!letter) return null;
  const tone = letter === "A" ? "success" : letter === "B" ? "info" : letter === "C" ? "warning" : "error";
  return <ErgStatusChip dot={false} tone={tone} label={letter} sx={{ flexShrink: 0 }} />;
}

/** "mở 2 lần · rời tab 3 lần · nghi gian lận: dán bị chặn 2": only when something happened. */
export function activityNote(row: Pick<StudentProgressRow, "opens" | "tabLeaves" | "integrity" | "marks">) {
  return [row.opens && row.opens > 1 ? `mở ${row.opens} lần` : "", row.tabLeaves ? `rời tab ${row.tabLeaves} lần` : "", integrityNote(row.integrity) && `nghi gian lận: ${integrityNote(row.integrity)}`, fastAnswerNote(row.integrity, row.marks?.length)].filter(Boolean).join(" · ");
}

/** "Theo học sinh" on wide screens: one row per student, wrong questions as chips that open the answer. */
export function LiveStudentsTable({ classWrong, onGrade, onOpen, reviewsOf, rows }: {
  classWrong: ClassWrong;
  onGrade: (row: StudentProgressRow) => (() => void) | undefined;
  onOpen: (row: StudentProgressRow) => void;
  reviewsOf: (row: StudentProgressRow) => AnswerReview[] | undefined;
  rows: StudentProgressRow[];
}) {
  return (
    <ErgTable sx={{ display: { xs: "none", lg: "table" }, minWidth: 860 }}>
      <TableHead>
        <TableRow>
          <TableCell>Học sinh</TableCell>
          <TableCell>Trạng thái</TableCell>
          <TableCell>Tiến độ</TableCell>
          <TableCell>
            Câu sai
            <Typography variant="caption" component="span" sx={{ display: "block", color: "text.secondary" }}>số câu trong gói gốc, không theo thứ tự trộn</Typography>
          </TableCell>
          <TableCell align="center">Điểm</TableCell>
          <TableCell>Hoạt động cuối</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((row) => {
          const wrong = (reviewsOf(row) ?? []).filter((review) => review.mark === "w");
          const grade = onGrade(row);
          const note = activityNote(row);
          return (
            <TableRow key={row.id} hover>
              <TableCell>
                <Button onClick={() => onOpen(row)} size="small" variant="text" sx={{ color: "text.primary", fontWeight: "fontWeightMedium", gap: 1.25, justifyContent: "flex-start", minWidth: 0, px: 0.5, textAlign: "left" }}>
                  <ErgPersonAvatar name={row.name} size={32} />
                  {row.name}
                </Button>
              </TableCell>
              <TableCell>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <ProgressStatusBadge row={row} />
                  {grade ? <Button size="small" variant="outlined" onClick={grade}>Chấm bài</Button> : null}
                </Box>
                {note ? <Typography variant="caption" component="p" sx={{ color: "error.main", mt: 0.5 }}>{note}</Typography> : null}
              </TableCell>
              <TableCell>
                <Typography variant="body2">{row.detail ?? `${row.progress}%`}</Typography>
                {row.marks ? <Box sx={{ mt: 0.5, maxWidth: 360 }}><QuestionMarksStrip current={row.current} marks={row.marks} size={12} /></Box> : null}
              </TableCell>
              <TableCell>
                {wrong.length ? (
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, maxWidth: 280 }}>
                    {wrong.map((review) => <ReviewChip classWrong={classWrong.get(review.questionId)} key={review.questionId} review={review} />)}
                  </Box>
                ) : <Typography variant="body2" sx={{ color: "text.secondary" }}>—</Typography>}
              </TableCell>
              <TableCell align="center" sx={{ fontWeight: "fontWeightMedium" }}><Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.75 }}>{scoreLabel(row)}<LetterGradeChip row={row} /></Box></TableCell>
              <TableCell sx={{ color: "text.secondary" }}>{row.timestamp}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </ErgTable>
  );
}
