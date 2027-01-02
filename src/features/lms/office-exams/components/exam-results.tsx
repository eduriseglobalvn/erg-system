import { useState } from "react";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { AppTile, ExamPage, fileSize, InstructionText, saveBlob } from "./exam-parts";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgPersonAvatar, ErgStatCards } from "@/components/erg-mui/erg-card-parts";
import { ErgEmptyState, ErgErrorState, ErgSkeleton, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { ErgDataTableShell, ErgTable } from "@/components/erg-mui/erg-table";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { allowRetake, downloadAttemptFiles, officeExamKeys, useExamAssignmentsQuery, useExamAttemptsQuery, useExamProgressQuery, useOfficeExamsQuery } from "@/features/lms/office-exams/office-exam-api";
import type { ExamAssignment, ExamAttempt, ExamStudentProgress } from "@/features/lms/office-exams/office-exam-types";

const KIND = { training: "Luyện tập", testing: "Kiểm tra" };
const minutes = (seconds: number) => `${Math.floor(seconds / 60)} phút ${seconds % 60} giây`;

/** How the classes did on one exam. ERG Exam sends the scores; nothing here is typed in by hand. */
export function ExamResults({ examId, onBack, selectedClassId }: { examId: string; onBack: () => void; selectedClassId?: string }) {
  const client = useQueryClient();
  const exams = useOfficeExamsQuery();
  const given = useExamAssignmentsQuery();
  const [chosen, setChosen] = useState("");
  const [student, setStudent] = useState<ExamStudentProgress | null>(null);
  const exam = exams.data?.find((item) => item.id === examId);
  const assignments = (given.data ?? []).filter((item) => item.examId === exam?.examId);
  const assignment = assignments.find((item) => item.id === chosen) ?? assignments.find((item) => item.classId === selectedClassId) ?? assignments[0];
  const progress = useExamProgressQuery(assignment?.id);
  const failed = [exams, given, progress].find((query) => query.isError);
  const back = <ErgButton onClick={onBack} size="small" startIcon={<ArrowBackRoundedIcon />} sx={{ mb: 0.5, ml: -1 }} variant="text">Đề thực hành Office</ErgButton>;
  const refresh = () => client.invalidateQueries({ queryKey: officeExamKeys.root });

  let body;
  if (failed) body = <ErgErrorState action={<ErgButton onClick={() => void refresh()} variant="outlined">Thử lại</ErgButton>} description="Kiểm tra mạng rồi thử lại." title="Chưa tải được kết quả" />;
  else if (exams.isPending || given.isPending || (assignment && progress.isPending)) body = <Stack spacing={1}>{[0, 1, 2, 3].map((row) => <ErgSkeleton height={48} key={row} variant="rounded" />)}</Stack>;
  else if (!assignment) body = <ErgEmptyState description="Giao đề cho lớp trước. Điểm tự hiện ở đây khi học sinh nộp bài trong ERG Exam." title="Đề này chưa giao cho lớp nào" />;
  else if (progress.data?.students.length === 0) body = <ErgEmptyState description="Thêm học sinh vào lớp để các em thấy bài." title="Lớp chưa có học sinh" />;
  else {
    body = (
      <ErgDataTableShell scrollLabel={`Kết quả lớp ${assignment.className}`}>
        <ErgTable sx={{ minWidth: 720 }}>
          <TableHead>
            <TableRow>
              <TableCell>Học sinh</TableCell>
              <TableCell>Kết quả</TableCell>
              <TableCell align="right">Điểm</TableCell>
              <TableCell align="right">Số lần nộp</TableCell>
              <TableCell>Nộp lần cuối</TableCell>
              <TableCell aria-label="Thao tác" />
            </TableRow>
          </TableHead>
          <TableBody>
            {progress.data?.students.map((item) => (
              <TableRow hover key={item.studentId}>
                <TableCell component="th" scope="row">
                  <Box sx={{ alignItems: "center", display: "flex", gap: 1.25 }}><ErgPersonAvatar name={item.studentName} size={32} />{item.studentName}</Box>
                </TableCell>
                <TableCell>
                  {item.attemptCount === 0 ? <ErgStatusChip label="Chưa nộp" tone="neutral" /> : <ErgStatusChip label={item.passed ? "Đạt" : "Chưa đạt"} tone={item.passed ? "success" : "error"} />}
                  {item.late ? <Typography component="div" sx={{ color: "text.secondary", mt: 0.5 }} variant="caption">Nộp trễ</Typography> : null}
                </TableCell>
                <TableCell align="right" sx={{ color: item.passed === false ? "error.main" : undefined, fontVariantNumeric: "tabular-nums", fontWeight: "fontWeightBold" }}>{item.countedScore ?? "–"}</TableCell>
                <TableCell align="right">{item.attemptCount}</TableCell>
                <TableCell>{item.lastSubmittedAt ? formatDateTimeVi(item.lastSubmittedAt) : "–"}</TableCell>
                <TableCell align="right">{item.attemptCount > 0 ? <ErgButton aria-label={`Xem bài của ${item.studentName}`} onClick={() => setStudent(item)} size="small" variant="text">Xem bài</ErgButton> : null}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </ErgTable>
      </ErgDataTableShell>
    );
  }

  return (
    <ExamPage
      actions={<ErgButton onClick={() => void refresh()} startIcon={<RefreshRoundedIcon />} variant="outlined">Làm mới</ErgButton>}
      back={back}
      description={assignment ? `${assignment.className} · ${KIND[assignment.kind]} · ${assignment.dueAt ? `hạn ${formatDateTimeVi(assignment.dueAt)}` : "không có hạn"}` : undefined}
      title={exam ? <><AppTile app={exam.app} size={36} />Kết quả: {exam.title}</> : "Kết quả"}
    >
      {assignments.length > 1 ? (
        <ErgSelect
          label="Lần giao"
          onChange={(event) => setChosen(event.target.value as string)}
          options={assignments.map((item) => ({ value: item.id, label: `${item.className} · ${KIND[item.kind]} · giao ${formatDateTimeVi(item.createdAt)}` }))}
          sx={{ maxWidth: 420 }}
          value={assignment?.id ?? ""}
        />
      ) : null}
      {assignment && !failed ? (
        <ErgStatCards
          items={[
            { hint: `trên ${assignment.studentCount} học sinh`, label: "Đã nộp", value: assignment.submittedCount },
            { hint: `điểm đạt từ ${assignment.passScore}/1000`, label: "Đạt", value: assignment.passedCount },
            { hint: "đã nộp nhưng chưa đủ điểm", label: "Chưa đạt", tone: "danger", value: assignment.submittedCount - assignment.passedCount },
          ]}
        />
      ) : null}
      {body}
      {student && assignment ? <StudentAttempts assignment={assignment} onClose={() => setStudent(null)} student={student} /> : null}
    </ExamPage>
  );
}

function StudentAttempts({ assignment, onClose, student }: { assignment: ExamAssignment; onClose: () => void; student: ExamStudentProgress }) {
  const client = useQueryClient();
  const query = useExamAttemptsQuery(assignment.id, student.studentId);
  const [chosen, setChosen] = useState("");
  const [granted, setGranted] = useState(student.retakeGranted);
  const attempts = query.data ?? [];
  const attempt = attempts.find((item) => item.id === chosen) ?? attempts[0];
  const retake = useMutation({
    mutationFn: () => allowRetake(assignment.id, student.studentId),
    onSuccess: () => {
      setGranted(true);
      toast.success(`${student.studentName} được làm lại một lần`);
      return client.invalidateQueries({ queryKey: officeExamKeys.results() });
    },
  });
  const download = useMutation({
    mutationFn: async (item: ExamAttempt) => saveBlob(await downloadAttemptFiles(assignment.id, item.id), `${student.studentName} - ${assignment.title}.zip`.replace(/[\\/:*?"<>|]/g, "")),
  });
  return (
    <ErgDialog
      actions={
        <>
          {assignment.kind === "testing" ? <ErgButton disabled={granted} loading={retake.isPending} onClick={() => retake.mutate()} variant="outlined">{granted ? "Đã cho làm lại" : "Cho làm lại"}</ErgButton> : null}
          {attempt?.fileSize ? <ErgButton loading={download.isPending} onClick={() => download.mutate(attempt)} startIcon={<DownloadRoundedIcon />}>Tải bài làm ({fileSize(attempt.fileSize)})</ErgButton> : null}
        </>
      }
      maxWidth="md"
      onClose={onClose}
      open
      title={student.studentName}
    >
      {query.isError ? <ErgErrorState action={<ErgButton onClick={() => void query.refetch()} variant="outlined">Thử lại</ErgButton>} description="Kiểm tra mạng rồi thử lại." title="Chưa tải được bài làm" /> : null}
      {query.isPending ? <ErgSkeleton height={240} variant="rounded" /> : null}
      {attempt ? (
        <Stack spacing={2}>
          {attempts.length > 1 ? (
            <ErgSelect
              label="Lần nộp"
              onChange={(event) => setChosen(event.target.value as string)}
              options={attempts.map((item) => ({ value: item.id, label: `${formatDateTimeVi(item.submittedAt)} · ${item.score} điểm` }))}
              value={attempt.id}
            />
          ) : null}
          <Typography variant="body2">
            <strong>{attempt.score}/1000 · {attempt.passed ? "Đạt" : "Chưa đạt"}</strong> · đúng {attempt.correctCount}/{attempt.taskCount} nhiệm vụ · làm trong {minutes(attempt.durationSeconds)} · nộp {formatDateTimeVi(attempt.submittedAt)}
          </Typography>
          <Stack component="ul" spacing={1.25} sx={{ listStyle: "none", m: 0, p: 0 }}>
            {attempt.tasks.map((task) => {
              const Icon = task.correct ? CheckCircleRoundedIcon : ErrorOutlineRoundedIcon;
              return (
                <Stack component="li" direction="row" key={`${task.projectIndex}-${task.taskIndex}`} spacing={1.25}>
                  <Icon aria-label={task.correct ? "Đúng" : "Sai"} fontSize="small" role="img" sx={{ color: task.correct ? "success.main" : "error.main", mt: 0.25 }} />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2"><strong>P{task.projectIndex + 1} · Nhiệm vụ {task.taskIndex + 1}.</strong> <InstructionText text={task.text} /></Typography>
                    {!task.correct && task.reason ? <Typography sx={{ color: "error.main" }} variant="caption">{task.reason}</Typography> : null}
                  </Box>
                </Stack>
              );
            })}
          </Stack>
        </Stack>
      ) : null}
    </ErgDialog>
  );
}
