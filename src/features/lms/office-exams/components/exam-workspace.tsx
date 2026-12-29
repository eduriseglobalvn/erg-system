import { useEffect, useState } from "react";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { ExamEditorPanes, type Place } from "./exam-editor-panes";
import { ExamInfoDialog } from "./exam-info-dialog";
import { AppTile, ExamPage, StateChip } from "./exam-parts";
import { ExamTrialPanes } from "./exam-trial-panes";
import { GiveExamDialog, type LmsClassOption } from "./give-exam-dialog";
import { ImportExamDialog } from "./import-exam-dialog";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgErrorState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { gapsOf, type Gap } from "@/features/lms/office-exams/office-exam-rules";
import type { ExamDraft } from "@/features/lms/office-exams/office-exam-types";
import { useExamEditor, type ExamEditor } from "@/features/lms/office-exams/use-exam-editor";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

type ExamWorkspaceProps = {
  classes: LmsClassOption[];
  examId: string;
  onBack: () => void;
  onPick: (projectId: string, taskId?: string) => void;
  onView: (view?: "trial") => void;
  picked: { projectId: string; taskId: string };
  selectedClassId?: string;
  view: "edit" | "trial";
};

const saveLabel = (editor: ExamEditor) => (editor.saveFailed ? "Chưa lưu được" : editor.saving || editor.dirty ? "Đang lưu…" : "Đã lưu");

export function ExamWorkspace({ examId, onBack, ...props }: ExamWorkspaceProps) {
  const editor = useExamEditor(examId, props.view === "trial");
  const back = <ErgButton onClick={onBack} size="small" startIcon={<ArrowBackRoundedIcon />} sx={{ mb: 0.5, ml: -1 }} variant="text">Đề thực hành Office</ErgButton>;
  if (editor.draft) return <LoadedExam {...props} back={back} draft={editor.draft} editor={editor} />;
  return (
    <ExamPage back={back} title="Đề thực hành Office">
      {editor.query.isError ? (
        <ErgErrorState action={<ErgButton onClick={() => void editor.query.refetch()} variant="outlined">Thử lại</ErgButton>} description="Đề có thể đã bị xoá, hoặc mạng đang chập chờn." title="Chưa mở được đề này" />
      ) : (
        <Stack direction={{ md: "row" }} spacing={2}><ErgSkeleton height={320} width="100%" /><ErgSkeleton height={320} width="100%" /></Stack>
      )}
    </ExamPage>
  );
}

function LoadedExam({ back, classes, draft, editor, onPick, onView, picked, selectedClassId, view }: Omit<ExamWorkspaceProps, "examId" | "onBack"> & { back: React.ReactNode; draft: ExamDraft; editor: ExamEditor }) {
  const [dialog, setDialog] = useState<"info" | "give" | "import" | null>(null);
  const [starting, setStarting] = useState(false);
  // The trial that was there when ERG Exam was called; the same one still there means the app has not answered yet.
  const [calledAt, setCalledAt] = useState<{ previous?: string } | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const goTo = (next: Place) => {
    onPick(next.projectId, next.taskId);
    setPlace(next);
  };
  // The chosen project and task arrive through the address, so the field is there only after that render.
  useEffect(() => {
    if (!place || picked.projectId !== place.projectId || (place.taskId && picked.taskId !== place.taskId)) return;
    const card = document.querySelector<HTMLElement>(`[data-spot="${place.spot}"]`);
    card?.scrollIntoView({ behavior: "smooth", block: "start" });
    card?.animate?.([{ outline: `3px solid ${t.color.primary}` }, { outline: "3px solid transparent" }], 1600);
  }, [picked.projectId, picked.taskId, place]);
  const close = () => setDialog(null);
  const waiting = calledAt !== null && calledAt.previous === draft.trial?.at;
  const comparable = draft.projects.some((project) => project.starter && project.answer);
  const gaps = gapsOf(editor.projects);
  const ready = draft.state === "ready" && !editor.dirty;

  /** ERG Exam works on what the server holds, so what is typed is saved before the app opens. */
  const runTrial = async () => {
    setStarting(true);
    try {
      await editor.flush();
      setCalledAt({ previous: draft.trial?.at });
      onView("trial");
      window.location.assign(`ergexam://trial/${draft.id}`);
    } catch {
      toast.error("Chưa lưu được thay đổi nên chưa chạy thử.");
    } finally {
      setStarting(false);
    }
  };

  const trial = view === "trial";
  const trialButton = (
    <ErgButton disabled={editor.conflict || !comparable} loading={starting} onClick={() => void runTrial()} startIcon={<PlayArrowRoundedIcon />} variant={ready ? "outlined" : "contained"}>
      {draft.state === "draft" ? "Lấy gợi ý bằng ERG Exam" : draft.trial ? "Chạy thử lại" : "Chạy thử bằng ERG Exam"}
    </ErgButton>
  );
  return (
    <ExamPage
      actions={
        <>
          {trial ? (
            <ErgButton onClick={() => onView()} variant="outlined">Quay lại soạn đề</ErgButton>
          ) : (
            <>
              <ErgButton disabled={editor.conflict} onClick={() => setDialog("info")} variant="outlined">Thông tin đề</ErgButton>
              {draft.trial ? <ErgButton onClick={() => onView("trial")} variant="outlined">Xem kết quả thử</ErgButton> : null}
            </>
          )}
          {trialButton}
          {ready ? <ErgButton onClick={() => setDialog("give")}>Giao cho lớp</ErgButton> : null}
        </>
      }
      back={back}
      description={
        trial && draft.trial
          ? `Chạy lúc ${formatDateTimeVi(draft.trial.at)} trên máy ${draft.trial.machine} · ERG Exam ${draft.trial.appVersion}`
          : <>{draft.course} · {draft.minutes} phút · đạt {draft.passScore}/1000 · <Typography component="span" role="status" sx={{ color: editor.saveFailed ? "error.main" : "inherit" }} variant="body2">{saveLabel(editor)}</Typography></>
      }
      title={<><AppTile app={draft.app} size={36} />{trial ? `Chạy thử: ${draft.title}` : draft.title}<StateChip state={draft.state} /></>}
    >
      {editor.conflict ? (
        <Alert action={<ErgButton color="inherit" onClick={() => void editor.reload()} size="small" variant="text">Tải bản mới</ErgButton>} severity="warning">
          Đề này vừa được sửa ở nơi khác. Tải bản mới để soạn tiếp; phần bạn gõ từ lúc đó sẽ mất.
        </Alert>
      ) : editor.saveFailed ? (
        <Alert action={<ErgButton color="inherit" onClick={() => void editor.flush().catch(() => undefined)} size="small" variant="text">Lưu lại</ErgButton>} severity="error">
          Thay đổi chưa lên được máy chủ. Giữ trang này mở và thử lại.
        </Alert>
      ) : null}
      {!trial && gaps.length > 0 ? <GapList gaps={gaps} onGoTo={goTo} trialReady={comparable} /> : null}
      {trial ? <ExamTrialPanes draft={draft} onOpenTask={onPick} onRetry={() => void runTrial()} waiting={waiting} /> : <ExamEditorPanes draft={draft} editor={editor} onGoTo={goTo} onImport={() => setDialog("import")} onPick={onPick} picked={picked} />}
      {dialog === "info" ? <ExamInfoDialog initial={draft} onClose={close} onSubmit={editor.saveInfo} /> : null}
      {dialog === "give" ? <GiveExamDialog classes={classes} exam={draft} onClose={close} selectedClassId={selectedClassId} /> : null}
      {dialog === "import" ? <ImportExamDialog app={draft.app} editor={editor} examId={draft.id} onClose={close} /> : null}
    </ExamPage>
  );
}

/** What is left before the exam can go to a class. Each line leads to its place. */
function GapList({ gaps, onGoTo, trialReady }: { gaps: Gap[]; onGoTo: (place: Place) => void; trialReady: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Alert
      action={
        <>
          <ErgButton color="inherit" onClick={() => onGoTo(gaps[0])} size="small" variant="text">Tới chỗ thiếu đầu tiên</ErgButton>
          <ErgButton aria-expanded={open} color="inherit" onClick={() => setOpen(!open)} size="small" variant="text">{open ? "Thu gọn" : "Xem hết"}</ErgButton>
        </>
      }
      severity="info"
      sx={{ flexWrap: "wrap" }}
    >
      Còn {gaps.length} chỗ cần điền trước khi giao đề cho lớp. Đầu tiên: {gaps[0].text}.{trialReady ? "" : " Muốn lấy gợi ý điều kiện chấm, cần ít nhất một project có đủ file gốc và file đáp án."}
      {open ? (
        <Box component="ul" sx={{ listStyle: "none", maxHeight: 220, m: 0, mt: 1, overflowY: "auto", p: 0 }}>
          {gaps.map((gap) => <li key={`${gap.projectId}-${gap.taskId ?? ""}-${gap.text}`}><Link component="button" onClick={() => onGoTo(gap)} sx={{ py: 0.25, textAlign: "left" }} type="button" variant="body2">{gap.text}</Link></li>)}
        </Box>
      ) : null}
    </Alert>
  );
}
