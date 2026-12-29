import Box from "@mui/material/Box";
import type { Theme } from "@mui/material/styles";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";

import { ChecksCard } from "./checks-card";
import { ExamOutline } from "./exam-outline";
import { Card } from "./exam-parts";
import { ProjectFilesCard } from "./project-files-card";
import { TaskForm } from "./task-form";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { newProject, newTask, type Gap } from "@/features/lms/office-exams/office-exam-rules";
import type { EditableProject, ExamDraft, ExamTask } from "@/features/lms/office-exams/office-exam-types";
import type { ExamEditor } from "@/features/lms/office-exams/use-exam-editor";

export type Place = Pick<Gap, "projectId" | "spot" | "taskId">;

/** Outline on the left, the chosen task in the middle, how it is graded on the right. One column on small screens. */
type ExamEditorPanesProps = {
  draft: ExamDraft;
  editor: ExamEditor;
  onImport: () => void;
  onPick: (projectId: string, taskId?: string) => void;
  /** Opens a place and brings it into view. */
  onGoTo: (place: Place) => void;
  picked: { projectId: string; taskId: string };
};

export function ExamEditorPanes({ draft, editor, onGoTo, onImport, onPick, picked }: ExamEditorPanesProps) {
  const { change, projects } = editor;
  const stacked = useMediaQuery((theme: Theme) => theme.breakpoints.down("md"));
  const project = projects.find((item) => item.id === picked.projectId) ?? projects[0];
  const task = project?.tasks.find((item) => item.id === picked.taskId) ?? project?.tasks[0];
  const projectNumber = project ? projects.indexOf(project) + 1 : 0;

  const skills = [...new Set(projects.flatMap((item) => item.tasks).map((item) => item.skill.trim()).filter(Boolean))];

  const changeProject = (id: string, next: (project: EditableProject) => EditableProject) => change((all) => all.map((item) => (item.id === id ? next(item) : item)));
  const changeTask = (next: Partial<ExamTask>) =>
    project && task && changeProject(project.id, (item) => ({ ...item, tasks: item.tasks.map((other) => (other.id === task.id ? { ...other, ...next } : other)) }));
  const addProject = () => {
    const added = newProject(`Project ${projects.length + 1}`);
    change((all) => [...all, added]);
    onPick(added.id, added.tasks[0].id);
  };
  const addTask = () => {
    if (!project) return;
    const added = newTask();
    changeProject(project.id, (item) => ({ ...item, tasks: [...item.tasks, added] }));
    onPick(project.id, added.id);
  };

  return (
    <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { lg: "250px minmax(0, 1fr) 372px", md: "230px minmax(0, 1fr)", xs: "minmax(0, 1fr)" }, gridTemplateRows: { lg: "auto 1fr", md: "auto auto 1fr" } }}>
      <ExamOutline
        onAddProject={addProject}
        onAddTask={addTask}
        onMoveProject={(id, by) => change((all) => moveItem(all, all.findIndex((item) => item.id === id), by))}
        onImport={onImport}
        onPick={(projectId, taskId) => (taskId && stacked ? onGoTo({ projectId, spot: "text", taskId }) : onPick(projectId, taskId))}
        onRemoveProject={(id) => change((all) => all.filter((item) => item.id !== id))}
        onRename={(id, title) => changeProject(id, (item) => ({ ...item, title }))}
        projects={projects}
        selectedProjectId={project?.id}
        selectedTaskId={task?.id}
      />
      {project ? (
        <Box sx={{ gridColumn: { md: 2 }, gridRow: { md: 1 }, minWidth: 0 }}>
          {task ? (
            <TaskForm
              count={project.tasks.length}
              index={project.tasks.indexOf(task)}
              key={task.id}
              onChange={changeTask}
              onMove={(by) => changeProject(project.id, (item) => ({ ...item, tasks: moveItem(item.tasks, item.tasks.findIndex((other) => other.id === task.id), by) }))}
              onRemove={() => changeProject(project.id, (item) => ({ ...item, tasks: item.tasks.filter((other) => other.id !== task.id) }))}
              projectNumber={projectNumber}
              skills={skills}
              task={task}
            />
          ) : (
            <Card label="Nhiệm vụ" spot="tasks"><Typography sx={{ color: "text.secondary" }} variant="body2">Project này chưa có nhiệm vụ. Bấm “Thêm nhiệm vụ” ở danh sách.</Typography></Card>
          )}
        </Box>
      ) : (
        <Card label="Bắt đầu soạn đề" sx={{ gridColumn: { md: "2 / -1" } }}>
          <Typography component="h2" variant="h6">Đề chưa có project nào</Typography>
          <Typography sx={{ color: "text.secondary", mt: 0.5 }} variant="body2">Mỗi project là một file Office kèm vài nhiệm vụ. Bạn có thể dán cả đề đã soạn trong Word hay PDF, hoặc thêm từng project.</Typography>
          <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1, mt: 2 }}><ErgButton onClick={onImport} variant="outlined">Nhập đề có sẵn</ErgButton><ErgButton onClick={addProject} variant="outlined">Thêm project</ErgButton></Stack>
        </Card>
      )}
      {project && task ? (
        <Box sx={{ gridColumn: { lg: 3, md: 2 }, gridRow: { lg: "1 / span 2", md: 2 }, minWidth: 0, position: { lg: "sticky" }, top: { lg: 16 } }}>
          <ChecksCard app={draft.app} key={task.id} onChange={(checks) => changeTask({ checks })} project={project} task={task} />
        </Box>
      ) : null}
      {project ? (
        <Box sx={{ gridColumn: { md: 2 }, gridRow: { lg: 2, md: 3 }, minWidth: 0 }}>
          <ProjectFilesCard app={draft.app} editor={editor} examId={draft.id} key={project.id} number={projectNumber} project={project} />
        </Box>
      ) : null}
    </Box>
  );
}

function moveItem<T>(items: T[], from: number, by: number) {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(from + by, 0, item);
  return next;
}
