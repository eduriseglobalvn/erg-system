import { useLocation, useNavigate } from "@tanstack/react-router";

import type { LmsClassOption } from "./give-exam-dialog";
import { ExamList } from "./exam-list";
import { ExamResults } from "./exam-results";
import { ExamWorkspace } from "./exam-workspace";
import { teacherPath } from "@/platform/workspaces/workspace-paths";

/** `?exam=` opens one exam, `&view=trial` its trial run, `&view=results` the scores, `&project=&task=` the task being written: all survive a reload. */
export function OfficeExamsPage({ classes, selectedClassId }: { classes: LmsClassOption[]; selectedClassId?: string }) {
  const navigate = useNavigate();
  const search = useLocation({ select: (location) => new URLSearchParams(location.searchStr) });
  const examId = search.get("exam");
  const open = (place: Partial<Record<"exam" | "view" | "project" | "task", string>> = {}, replace = false) => {
    const query = new URLSearchParams(place).toString();
    void navigate({ href: `${teacherPath("/homework/office-exams")}${query ? `?${query}` : ""}`, replace, resetScroll: !replace });
  };
  if (!examId) return <ExamList classes={classes} onOpen={(exam, view) => open({ exam, ...(view ? { view } : {}) })} selectedClassId={selectedClassId} />;
  if (search.get("view") === "results") return <ExamResults examId={examId} onBack={() => open()} selectedClassId={selectedClassId} />;
  return (
    <ExamWorkspace
      classes={classes}
      examId={examId}
      key={examId}
      onBack={() => open()}
      onPick={(project, task) => open({ exam: examId, project, ...(task ? { task } : {}) }, search.get("view") !== "trial")}
      onView={(view) => open({ exam: examId, ...(view ? { view } : {}) })}
      picked={{ projectId: search.get("project") ?? "", taskId: search.get("task") ?? "" }}
      selectedClassId={selectedClassId}
      view={search.get("view") === "trial" ? "trial" : "edit"}
    />
  );
}
