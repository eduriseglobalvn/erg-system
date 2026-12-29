import { useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import UploadFileRoundedIcon from "@mui/icons-material/UploadFileRounded";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { Card } from "./exam-parts";
import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { taskProblem } from "@/features/lms/office-exams/office-exam-rules";
import type { ExamProject } from "@/features/lms/office-exams/office-exam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

// Marked only once both files are in: on a new exam every row would carry the sign and say nothing.
const projectProblem = (project: ExamProject) =>
  project.tasks.length === 0 ? "Chưa có nhiệm vụ" : project.tasks.some(taskProblem) ? "Có nhiệm vụ chưa xong" : null;

function Problem({ text }: { text: string | null }) {
  return text ? <WarningAmberRoundedIcon color="warning" fontSize="small" titleAccess={text} /> : null;
}

type ExamOutlineProps = {
  onAddProject: () => void;
  onAddTask: () => void;
  onImport: () => void;
  onMoveProject: (id: string, by: number) => void;
  onPick: (projectId: string, taskId?: string) => void;
  onRemoveProject: (id: string) => void;
  onRename: (id: string, title: string) => void;
  projects: ExamProject[];
  selectedProjectId?: string;
  selectedTaskId?: string;
};

export function ExamOutline({ onAddProject, onAddTask, onImport, onMoveProject, onPick, onRemoveProject, onRename, projects, selectedProjectId, selectedTaskId }: ExamOutlineProps) {
  const [renaming, setRenaming] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const selected = projects.find((project) => project.id === selectedProjectId);
  const at = selected ? projects.indexOf(selected) : -1;
  return (
    <Card component="nav" label="Các project và nhiệm vụ" sx={{ gridRow: { lg: "1 / span 2", md: "1 / span 3" }, maxHeight: { md: "calc(100dvh - 120px)", xs: "40dvh" }, overflowY: "auto", p: 1, position: { md: "sticky" }, top: { md: 16 } }}>
      <List dense disablePadding>
        {projects.map((project, index) => {
          const open = project.id === selectedProjectId;
          return (
            <Box component="li" key={project.id}>
              <ListItemButton aria-expanded={open} onClick={() => onPick(project.id)} sx={{ borderRadius: `${t.radius.control}px`, gap: 1 }}>
                <ListItemText primary={`${index + 1}. ${project.title}`} slotProps={{ primary: { noWrap: true, sx: { fontWeight: "fontWeightBold" }, title: project.title } }} />
                <Typography aria-label={`Xong ${project.tasks.length - project.tasks.filter(taskProblem).length} trong ${project.tasks.length} nhiệm vụ`} sx={{ color: "text.secondary" }} variant="caption">{project.tasks.length - project.tasks.filter(taskProblem).length}/{project.tasks.length}</Typography>
                <Problem text={project.starter && project.answer ? projectProblem(project) : null} />
              </ListItemButton>
              {open ? (
                <>
                  <Stack direction="row" sx={{ pl: 1 }}>
                    <ErgIconButton label="Đổi tên project" onClick={() => setRenaming(project.title)} size="small"><EditOutlinedIcon fontSize="small" /></ErgIconButton>
                    <ErgIconButton disabled={at === 0} label="Đưa project lên" onClick={() => onMoveProject(project.id, -1)} size="small"><ArrowUpwardRoundedIcon fontSize="small" /></ErgIconButton>
                    <ErgIconButton disabled={at === projects.length - 1} label="Đưa project xuống" onClick={() => onMoveProject(project.id, 1)} size="small"><ArrowDownwardRoundedIcon fontSize="small" /></ErgIconButton>
                    <ErgIconButton label="Xoá project" onClick={() => setRemoving(true)} size="small"><DeleteOutlineRoundedIcon fontSize="small" /></ErgIconButton>
                  </Stack>
                  <List dense disablePadding>
                    {project.tasks.map((task, taskIndex) => (
                      <Box component="li" key={task.id}>
                        <ListItemButton aria-current={task.id === selectedTaskId ? "true" : undefined} onClick={() => onPick(project.id, task.id)} selected={task.id === selectedTaskId} sx={{ borderRadius: `${t.radius.control}px`, gap: 1, pl: 3 }}>
                          <ListItemText primary={`${taskIndex + 1}. ${task.text.replace(/\*\*/g, "") || "Nhiệm vụ mới"}`} slotProps={{ primary: { sx: { display: "-webkit-box", overflow: "hidden", WebkitBoxOrient: "vertical", WebkitLineClamp: 2 } } }} />
                          <Problem text={project.starter && project.answer ? taskProblem(task) : null} />
                        </ListItemButton>
                      </Box>
                    ))}
                  </List>
                  <ErgButton onClick={onAddTask} size="small" startIcon={<AddIcon />} sx={{ ml: 2 }} variant="text">Thêm nhiệm vụ</ErgButton>
                </>
              ) : null}
            </Box>
          );
        })}
      </List>
      {projects.length ? (
        <Stack sx={{ alignItems: "flex-start", mt: 1 }}>
          <ErgButton onClick={onAddProject} size="small" startIcon={<AddIcon />} variant="text">Thêm project</ErgButton>
          <ErgButton onClick={onImport} size="small" startIcon={<UploadFileRoundedIcon />} variant="text">Nhập đề và nhiều file</ErgButton>
        </Stack>
      ) : <Typography sx={{ color: "text.secondary", p: 1 }} variant="body2">Danh sách project sẽ hiện ở đây.</Typography>}
      {selected && renaming !== null ? (
        <ErgDialog
          actions={<><ErgButton onClick={() => setRenaming(null)} variant="text">Huỷ</ErgButton><ErgButton disabled={!renaming.trim()} form="office-project-name" type="submit">Lưu</ErgButton></>}
          maxWidth="xs"
          onClose={() => setRenaming(null)}
          open
          title="Đổi tên project"
        >
          <form id="office-project-name" onSubmit={(event) => { event.preventDefault(); onRename(selected.id, renaming.trim()); setRenaming(null); }}>
            <ErgTextField autoFocus label="Tên project" onChange={(event) => setRenaming(event.target.value)} slotProps={{ htmlInput: { maxLength: 200 } }} value={renaming} />
          </form>
        </ErgDialog>
      ) : null}
      <ErgConfirmDialog
        confirmLabel="Xoá project"
        description="Các file, nhiệm vụ và điều kiện chấm của project này bị xoá, không khôi phục được."
        destructive
        onCancel={() => setRemoving(false)}
        onConfirm={() => { if (selected) onRemoveProject(selected.id); setRemoving(false); }}
        open={removing}
        title={`Xoá “${selected?.title ?? ""}”?`}
      />
    </Card>
  );
}
