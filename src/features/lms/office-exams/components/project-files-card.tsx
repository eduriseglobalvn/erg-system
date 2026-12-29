import { useState } from "react";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import UploadFileRoundedIcon from "@mui/icons-material/UploadFileRounded";
import Box from "@mui/material/Box";
import Collapse from "@mui/material/Collapse";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { Card, fileSize, saveBlob } from "./exam-parts";
import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { deleteExamFile, downloadExamFile, uploadExamFile } from "@/features/lms/office-exams/office-exam-api";
import { fileProblem, projectHeading } from "@/features/lms/office-exams/office-exam-rules";
import { APP_META, EXTRA_TYPES, type ExamProject, type FileKind, type FileRef, type OfficeApp } from "@/features/lms/office-exams/office-exam-types";
import type { ExamEditor } from "@/features/lms/office-exams/use-exam-editor";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const saveToDisk = async (examId: string, file: FileRef) => saveBlob(await downloadExamFile(examId, file.id), file.name);

export function ProjectFilesCard({ app, editor, examId, number, project }: { app: OfficeApp; editor: ExamEditor; examId: string; number: number; project: ExamProject }) {
  const [busy, setBusy] = useState<FileKind | null>(null);
  const [dragging, setDragging] = useState(false);
  const complete = Boolean(project.starter && project.answer);
  const [open, setOpen] = useState(!complete);
  const { extension, name } = APP_META[app];

  const upload = async (kind: FileKind, files: File[]) => {
    setBusy(kind);
    for (const file of files) {
      const problem = fileProblem(file, kind, app);
      if (problem) toast.error(problem);
      else await editor.run(() => uploadExamFile(examId, project.id, kind, file), `Chưa tải được ${file.name}`);
    }
    setBusy(null);
  };
  const picker = (kind: FileKind, label: string) => (
    <ErgButton component="label" disabled={busy !== null} loading={busy === kind} size="small" startIcon={kind === "extra" ? <UploadFileRoundedIcon /> : undefined} variant={kind === "extra" || project[kind] ? "text" : "outlined"}>
      {label}
      <input accept={kind === "extra" ? EXTRA_TYPES.join(",") : extension} aria-label={label} hidden multiple={kind === "extra"} onChange={(event) => { const files = [...(event.target.files ?? [])]; event.target.value = ""; void upload(kind, files); }} type="file" />
    </ErgButton>
  );
  const row = (file: FileRef, action: React.ReactNode) => (
    <Stack direction="row" key={file.id} spacing={1.25} sx={{ alignItems: "center", border: 1, borderColor: "divider", borderRadius: `${t.radius.control}px`, minWidth: 0, px: 1.5, py: 0.75 }}>
      <InsertDriveFileOutlinedIcon fontSize="small" sx={{ color: "text.secondary" }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Link component="button" noWrap onClick={() => void saveToDisk(examId, file).catch(() => toast.error(`Chưa tải được ${file.name}`))} sx={{ display: "block", maxWidth: "100%" }} title={`Tải ${file.name}`} type="button" underline="hover" variant="body2">{file.name}</Link>
        <Typography sx={{ color: "text.secondary" }} variant="caption">{fileSize(file.size)}</Typography>
      </Box>
      {action}
    </Stack>
  );
  const single = (kind: "starter" | "answer", title: string, note: string) => {
    const file = project[kind];
    return (
      <Box data-spot={kind}>
        <Typography component="h3" variant="subtitle2">{title}</Typography>
        <Typography sx={{ color: "text.secondary", display: "block", mb: 0.75 }} variant="caption">{note}</Typography>
        {file ? row(file, picker(kind, "Thay")) : picker(kind, `Chọn file ${extension}`)}
      </Box>
    );
  };

  return (
    <Card label={`File của project ${number}`}>
      <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="h2" noWrap title={project.title} variant="h6">{projectHeading(number, project.title)}</Typography>
          {open ? null : <Typography sx={{ color: "text.secondary" }} variant="body2">Đã có file gốc và file đáp án · {project.extras.length ? `${project.extras.length} file bổ trợ` : "không có file bổ trợ"}</Typography>}
        </Box>
        {complete ? <ErgButton aria-expanded={open} onClick={() => setOpen(!open)} size="small" variant="text">{open ? "Thu gọn" : "Xem file"}</ErgButton> : null}
      </Stack>
      <Collapse in={open}>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 250px), 1fr))", mt: 1.5 }}>
        {single("starter", "File gốc", `Học sinh mở file ${name} này để làm bài`)}
        {single("answer", "File đáp án", "Bài đã làm đúng, để gợi ý điều kiện và chạy thử")}
      </Box>
      <Box
        onDragLeave={() => setDragging(false)}
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDrop={(event) => { event.preventDefault(); setDragging(false); if (!busy) void upload("extra", [...event.dataTransfer.files]); }}
        sx={{ border: "1px dashed", borderColor: dragging ? "primary.main" : "divider", borderRadius: `${t.radius.control}px`, mt: 2, p: 1.5 }}
      >
        <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1, justifyContent: "space-between" }}>
          <Box>
            <Typography component="h3" variant="subtitle2">File bổ trợ</Typography>
            <Typography sx={{ color: "text.secondary" }} variant="caption">Ảnh, dữ liệu, mô hình 3D để chèn vào bài. Nằm sẵn cạnh file gốc trên máy học sinh.</Typography>
          </Box>
          {picker("extra", "Thêm file")}
        </Stack>
        {project.extras.length ? (
          <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: { sm: "repeat(2, minmax(0, 1fr))" }, mt: 1 }}>
            {project.extras.map((file) => row(file, <ErgIconButton disabled={busy !== null} label={`Bỏ ${file.name}`} onClick={() => void editor.run(() => deleteExamFile(examId, file.id), `Chưa bỏ được ${file.name}`)} size="small"><CloseRoundedIcon fontSize="small" /></ErgIconButton>))}
          </Box>
        ) : null}
      </Box>
      </Collapse>
    </Card>
  );
}
