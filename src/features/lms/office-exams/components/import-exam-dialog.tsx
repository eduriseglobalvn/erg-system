import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { uploadExamFile } from "@/features/lms/office-exams/office-exam-api";
import { boldQuoted, MAX_PROJECTS, matchFiles, newProject, newTask, parseExamText, projectHeading } from "@/features/lms/office-exams/office-exam-rules";
import { APP_META, type OfficeApp } from "@/features/lms/office-exams/office-exam-types";
import type { ExamEditor } from "@/features/lms/office-exams/use-exam-editor";

type Kind = "starter" | "answer";
const KINDS: Array<{ kind: Kind; label: string }> = [{ kind: "starter", label: "Chọn các file gốc" }, { kind: "answer", label: "Chọn các file đáp án" }];

/**
 * Turns an exam sheet the teacher already has (text plus "Project 01.docx"…) into projects and tasks.
 * Without text, the files go to the projects already there, by their place in the list. Grading rules still have to be added.
 */
export function ImportExamDialog({ app, editor, examId, onClose }: { app: OfficeApp; editor: ExamEditor; examId: string; onClose: () => void }) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<Record<Kind, File[]>>({ answer: [], starter: [] });
  const [progress, setProgress] = useState<string | null>(null);
  const existing = editor.projects.length;
  const found = parseExamText(text);
  const tasks = found.reduce((sum, project) => sum + project.tasks.length, 0);
  const pasted = text.trim() !== "";
  const numbers = pasted ? found.map((project) => project.number) : editor.projects.map((_, index) => index + 1);
  const matched = { answer: matchFiles(files.answer, numbers, app), starter: matchFiles(files.starter, numbers, app) };
  const uploads = matched.answer.byNumber.size + matched.starter.byNumber.size;
  const tooMany = existing + found.length > MAX_PROJECTS;

  const start = async () => {
    const added = found.map((project) => ({ ...newProject(project.title), tasks: project.tasks.map((task) => newTask(boldQuoted(task))) }));
    const targets = pasted ? added : editor.projects;
    setProgress("Đang lưu…");
    try {
      if (added.length) {
        editor.change((all) => [...all, ...added]);
        await editor.flush();
      }
      let done = 0;
      let failed = 0;
      for (const { kind } of KINDS) {
        for (const [index, number] of numbers.entries()) {
          const file = matched[kind].byNumber.get(number);
          if (!file) continue;
          done += 1;
          setProgress(`Đang tải file ${done}/${uploads}…`);
          if (!(await editor.run(() => uploadExamFile(examId, targets[index].id, kind, file), `Chưa tải được ${file.name}`))) failed += 1;
        }
      }
      if (!failed) toast.success([added.length ? `${added.length} project, ${tasks} nhiệm vụ` : "", uploads ? `${uploads} file` : ""].filter(Boolean).join(" và ") + " đã vào đề");
    } catch {
      toast.error("Nội dung đã vào trang soạn nhưng chưa lưu được. Bấm “Lưu lại”.");
    }
    onClose();
  };
  const action = progress ?? (found.length ? `Nhập ${found.length} project` : uploads ? `Tải ${uploads} file` : "Nhập");
  return (
    <ErgDialog
      actions={<><ErgButton disabled={progress !== null} onClick={onClose} variant="text">Huỷ</ErgButton><ErgButton disabled={pasted ? found.length === 0 || tooMany : uploads === 0} loading={progress !== null} onClick={() => void start()}>{action}</ErgButton></>}
      description={existing ? "Dán nội dung đề để thêm project mới. Chỉ muốn thêm file cho các project đang có thì để trống ô này." : "Dán nội dung đề từ Word hoặc PDF. Trang tự tách project và nhiệm vụ; điều kiện chấm bạn thêm sau."}
      maxWidth="md"
      onClose={progress === null ? onClose : undefined}
      open
      title="Nhập đề và nhiều file"
    >
      <Stack spacing={2}>
        <ErgTextField autoFocus label="Nội dung đề" maxRows={12} minRows={7} multiline onChange={(event) => setText(event.target.value)} placeholder={"Project 01 - Tên project\nTask 1: Yêu cầu…\nTask 2: Yêu cầu…"} slotProps={{ inputLabel: { shrink: true } }} value={text} />
        {!pasted ? null : found.length === 0 ? (
          <Alert severity="warning">Chưa thấy project nào. Mỗi project cần một dòng “Project 01 - Tên”. Mỗi nhiệm vụ bắt đầu bằng “Task 1:”, “Nhiệm vụ 1:” hoặc “Câu 1:”.</Alert>
        ) : tooMany ? (
          <Alert severity="error">Một đề có tối đa {MAX_PROJECTS} project. Hãy chia thành nhiều đề.</Alert>
        ) : (
          <Alert severity="success">
            Thấy {found.length} project, {tasks} nhiệm vụ.{existing ? ` Sẽ thêm vào sau ${existing} project đang có.` : ""} Kiểm tra số nhiệm vụ trước khi nhập:
            <Box component="ul" sx={{ listStyle: "none", m: 0, maxHeight: 140, mt: 0.5, overflowY: "auto", p: 0 }}>{found.map((project, index) => <li key={`${index}-${project.number}`}>{projectHeading(project.number, project.title)}: {project.tasks.length} nhiệm vụ</li>)}</Box>
          </Alert>
        )}
        {KINDS.map(({ kind, label }) => {
          const { byNumber, unused } = matched[kind];
          const missing = numbers.filter((number) => !byNumber.has(number));
          return (
            <Box key={kind}>
              <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1.5 }}>
                <ErgButton component="label" variant="outlined">
                  {label}
                  <input accept={APP_META[app].extension} aria-label={label} hidden multiple onChange={(event) => setFiles({ ...files, [kind]: [...(event.target.files ?? [])] })} type="file" />
                </ErgButton>
                <Typography sx={{ color: "text.secondary" }} variant="body2">{files[kind].length ? `Ghép được ${byNumber.size} trong ${files[kind].length} file` : kind === "starter" ? `Tên file cần có số project, như “Project 01${APP_META[app].extension}”. Có thể thêm sau.` : "Bài đã làm đúng, cũng đặt tên theo số project."}</Typography>
              </Stack>
              {files[kind].length && missing.length ? <Typography sx={{ color: "text.secondary", mt: 0.5 }} variant="body2">Chưa có file cho project: {missing.join(", ")}</Typography> : null}
              {unused.length ? <Typography sx={{ color: "warning.main", mt: 0.5 }} variant="body2">Không dùng: {unused.map((file) => file.name).join(", ")}. File cần đúng đuôi {APP_META[app].extension} và có số project trong tên.</Typography> : null}
            </Box>
          );
        })}
      </Stack>
    </ErgDialog>
  );
}
