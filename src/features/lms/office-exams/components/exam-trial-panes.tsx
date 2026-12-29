import { useEffect, useState } from "react";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

import { Card } from "./exam-parts";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { ErgDataTableShell, ErgTable } from "@/components/erg-mui/erg-table";
import { ERG_EXAM_DOWNLOAD_URL } from "@/features/lms/office-exams/erg-exam-app";
import { projectHeading } from "@/features/lms/office-exams/office-exam-rules";
import { isStepsCheck, type ExamDraft, type ExamTask, type TaskTrial } from "@/features/lms/office-exams/office-exam-types";

const HOW = [
  ["Trang này gọi ERG Exam", "Trình duyệt hỏi có mở app không, bấm đồng ý. Đăng nhập app bằng tài khoản giáo viên này."],
  ["App mở Office thật", "App chấm file đáp án rồi chấm file gốc. Đừng bấm vào Office trong lúc đó."],
  ["Kết quả tự hiện ở đây", "Đề chuyển sang Sẵn sàng khi file đáp án đạt hết và file gốc chưa đạt nhiệm vụ nào. Sửa đề thì phải chạy thử lại."],
];

const APP_SHOULD_ANSWER_MS = 40_000;

function WaitingForApp({ onRetry }: { onRetry: () => void }) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), APP_SHOULD_ANSWER_MS);
    return () => clearTimeout(timer);
  }, []);
  return late ? (
    <Alert action={<ErgButton color="inherit" onClick={onRetry} size="small" variant="text">Gọi lại app</ErgButton>} role="status" severity="warning">
      Chưa có kết quả. Nếu ERG Exam đang chạy, cứ để nó làm xong. Nếu app không mở, hãy kiểm tra máy đã cài ERG Exam rồi gọi lại.
    </Alert>
  ) : <Alert role="status" severity="info">Đang chờ ERG Exam. Mỗi project mất khoảng 10 giây, kết quả tự hiện ở đây.</Alert>;
}

function Mark({ ok, text }: { ok: boolean; text: string }) {
  const Icon = ok ? CheckCircleRoundedIcon : ErrorOutlineRoundedIcon;
  return <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", color: ok ? "success.main" : "error.main" }}><Icon fontSize="small" /><span>{text}</span></Stack>;
}

const onlySteps = (task: ExamTask) => task.checks.length > 0 && task.checks.every(isStepsCheck);
const wrong = (result: TaskTrial) => !result.answerPasses || result.starterPasses;

type ExamTrialPanesProps = { draft: ExamDraft; onOpenTask: (projectId: string, taskId: string) => void; onRetry: () => void; waiting: boolean };

export function ExamTrialPanes({ draft, onOpenTask, onRetry, waiting }: ExamTrialPanesProps) {
  const results = new Map((draft.trial?.projects ?? []).flatMap((project) => project.tasks).map((result) => [result.taskId, result]));
  const tasks = draft.projects.flatMap((project) => project.tasks);
  const bad = tasks.filter((task) => { const result = results.get(task.id); return result && wrong(result); }).length;
  const [showAll, setShowAll] = useState(false);
  const onlyBad = bad > 0 && !showAll;
  const shown = draft.projects
    .map((project, index) => ({ index, project, rows: project.tasks.map((task, number) => ({ number, result: results.get(task.id), task })).filter(({ result }) => !onlyBad || (result && wrong(result))) }))
    .filter(({ rows }) => rows.length > 0);
  const suggestions = draft.projects.reduce((sum, project) => sum + project.suggestions.length, 0);
  const withSteps = tasks.filter((task) => task.checks.some(isStepsCheck)).length;
  return (
    <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { lg: "minmax(0, 1fr) 340px" } }}>
      <Stack spacing={2} sx={{ minWidth: 0 }}>
        {waiting ? (
          <WaitingForApp onRetry={onRetry} />
        ) : !draft.trial ? (
          <ErgEmptyState description={draft.projects.some((project) => project.starter && project.answer) ? "Đề mới, hoặc đã được sửa sau lần chạy trước. Bấm nút phía trên để chạy bằng ERG Exam trên máy này." : "Chưa chạy được: cần ít nhất một project có đủ file gốc và file đáp án."} title="Chưa có kết quả chạy thử" />
        ) : draft.state === "draft" ? (
          <Alert severity="info">Đã so xong hai file, có {suggestions} gợi ý. Quay lại soạn đề để dùng gợi ý và điền {draft.missing.length} chỗ còn thiếu.</Alert>
        ) : bad > 0 ? (
          <Alert severity="error">{bad} trong {tasks.length} nhiệm vụ cần sửa. Chưa giao đề được cho đến khi file đáp án đạt hết và file gốc chưa đạt nhiệm vụ nào.</Alert>
        ) : (
          <Alert severity="success">Cả {tasks.length} nhiệm vụ đều chấm đúng. Đề đã giao cho lớp được.</Alert>
        )}
        {bad > 0 ? <ErgButton onClick={() => setShowAll(!showAll)} size="small" sx={{ alignSelf: "flex-start" }} variant="text">{showAll ? "Chỉ hiện nhiệm vụ cần sửa" : `Hiện cả ${tasks.length} nhiệm vụ`}</ErgButton> : null}
        {draft.trial ? shown.map(({ index, project, rows }) => (
          <ErgDataTableShell key={project.id} scrollLabel={`Kết quả chạy thử ${project.title}`}>
            <ErgTable sx={{ minWidth: 640 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ width: "56%" }}>{projectHeading(index + 1, project.title)}</TableCell>
                  <TableCell>File đáp án (phải đạt)</TableCell>
                  <TableCell>File gốc (phải chưa đạt)</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map(({ number, result, task }) => (
                    <TableRow key={task.id}>
                      <TableCell component="th" scope="row">
                        <Link component="button" onClick={() => onOpenTask(project.id, task.id)} sx={{ textAlign: "left" }} title="Mở nhiệm vụ này để sửa" type="button" underline="hover" variant="body2">{number + 1}. {task.text.replace(/\*\*/g, "")}</Link>
                        {result && !result.answerPasses && result.hint ? <Typography sx={{ color: "error.main" }} variant="caption">File đáp án: {result.hint}</Typography> : null}
                        {result?.starterPasses ? <Typography sx={{ color: "error.main", display: "block" }} variant="caption">Chưa làm gì đã đạt: điều kiện chưa đủ chặt, hoặc file gốc đã làm sẵn.</Typography> : null}
                      </TableCell>
                      {onlySteps(task) ? <TableCell colSpan={2}>Chỉ chấm cách làm, cần tự làm thử</TableCell> : result ? (
                        <>
                          <TableCell><Mark ok={result.answerPasses} text={result.answerPasses ? "Đúng (đạt)" : "Sai (chưa đạt)"} /></TableCell>
                          <TableCell><Mark ok={!result.starterPasses} text={result.starterPasses ? "Sai (đạt sẵn)" : "Đúng (chưa đạt)"} /></TableCell>
                        </>
                      ) : <TableCell colSpan={2}>Chưa có điều kiện hoặc file để chấm</TableCell>}
                    </TableRow>
                ))}
              </TableBody>
            </ErgTable>
          </ErgDataTableShell>
        )) : null}
        {withSteps > 0 ? <Typography sx={{ color: "text.secondary" }} variant="body2">{withSteps} nhiệm vụ có điều kiện về cách làm. Chạy thử không kiểm tra được phần này: hãy tự làm bài một lần trong ERG Exam.</Typography> : null}
      </Stack>
      <Card component="aside" label="Chạy thử diễn ra thế nào">
        <Typography component="h2" variant="h6">Chạy thử diễn ra thế nào</Typography>
        <Stack component="ol" spacing={1.5} sx={{ listStyle: "decimal", m: 0, mt: 1.5, pl: 2.5 }}>
          {HOW.map(([title, text]) => <li key={title}><Typography variant="subtitle2">{title}</Typography><Typography sx={{ color: "text.secondary" }} variant="body2">{text}</Typography></li>)}
        </Stack>
        <Alert severity="info" sx={{ mt: 2 }}>App không mở? Máy cần có Windows, Office bản desktop và ERG Exam đã cài. <Link href={ERG_EXAM_DOWNLOAD_URL}>Tải ERG Exam</Link></Alert>
      </Card>
    </Box>
  );
}
