import { useMemo, useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import DownloadForOfflineIcon from "@mui/icons-material/DownloadForOffline";
import Box from "@mui/material/Box";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { useLastGames } from "@/features/games/teacher/use-last-games";
import { TeacherPageFrame } from "@/features/lms/components/teacher-page-frame";
import { useAllQuestionBankQuestionsQuery } from "@/features/question-bank/api/question-bank-query";

import { CreateExerciseDialog } from "./create-exercise-dialog";
import { ExerciseBankFilters } from "./exercise-bank-filters";
import type { Exercise } from "./exercise-bank-model";
import { ExerciseCard } from "./exercise-card";
import { ExerciseQuestionDetailDialog } from "./exercise-question-detail-dialog";
import { selectExerciseQuestions } from "./select-exercise-questions";
import type { ExerciseBankController } from "./use-exercise-bank-controller";

// The whole bank at once made scrolling stutter on a phone.
const PAGE_SIZE = 24;

/** «Kho luyện tập»: one card per exercise, the same on a computer and on a phone. */
export function ExerciseBankView({ controller: c, onAssign, onOpenPortable }: { controller: ExerciseBankController; onAssign: (exerciseTitle: string) => void; onOpenPortable?: () => void }) {
  const [shown, setShown] = useState(PAGE_SIZE);
  const [menu, setMenu] = useState<{ anchor: HTMLElement; exercise: Exercise } | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const lastGames = useLastGames();
  const empty = c.items.length === 0;

  const preview = (exercise: Exercise) => {
    c.setSelectedExerciseId(exercise.id);
    setPreviewing(true);
  };
  const act = (run: (exercise: Exercise) => void) => () => {
    if (menu) run(menu.exercise);
    setMenu(null);
  };
  const own = menu?.exercise.source === "teacher";

  return (
    <TeacherPageFrame
      actions={
        <>
          {onOpenPortable ? <ErgButton onClick={onOpenPortable} startIcon={<DownloadForOfflineIcon />} variant="outlined">Gói offline</ErgButton> : null}
          <ErgButton onClick={c.openCreateDialog} startIcon={<AddIcon />} variant="contained">Tạo bài mới</ErgButton>
        </>
      }
      description={`${c.filteredExercises.length} bài phù hợp bộ lọc`}
      title="Kho luyện tập"
    >
      <ExerciseBankFilters controller={c} />
      {c.filteredExercises.length === 0 ? (
        <ErgEmptyState
          action={empty ? undefined : <ErgButton onClick={c.clearFilters} variant="outlined">Xoá lọc</ErgButton>}
          description={empty ? "Tạo bài mới, hoặc nhờ quản trị viên xuất bản bài cho trường của bạn." : "Thử đổi từ khoá hoặc xoá bộ lọc để xem lại kho bài."}
          title={empty ? "Chưa có bài tập nào" : "Không có bài phù hợp"}
        />
      ) : (
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 320px), 1fr))" }}>
          {c.filteredExercises.slice(0, shown).map((exercise) => (
            <ExerciseCard
              exercise={exercise}
              key={exercise.id}
              lastGame={lastGames.allowed && exercise.status === "published" ? lastGames.lastGameLabel(exercise.id) : undefined}
              onAssign={() => onAssign(exercise.title)}
              onMenu={(anchor) => setMenu({ anchor, exercise })}
              onPreview={() => preview(exercise)}
            />
          ))}
        </Box>
      )}
      {c.filteredExercises.length > shown ? (
        <ErgButton onClick={() => setShown(shown + PAGE_SIZE)} sx={{ alignSelf: "center" }} variant="outlined">Xem thêm {Math.min(PAGE_SIZE, c.filteredExercises.length - shown)} bài</ErgButton>
      ) : null}

      <Menu anchorEl={menu?.anchor} onClose={() => setMenu(null)} open={Boolean(menu)}>
        <MenuItem onClick={act(c.openEditDialog)}>Sửa bài tập</MenuItem>
        <MenuItem onClick={act(preview)}>Xem câu hỏi</MenuItem>
        <MenuItem disabled={c.saving} onClick={act((exercise) => void c.duplicateExercise(exercise.id))}>Nhân bản</MenuItem>
        {/* Only the owner shares or deletes. */}
        {own ? <MenuItem disabled={c.saving} onClick={act((exercise) => void c.toggleSharing(exercise))}>{menu?.exercise.shared ? "Thôi chia sẻ" : "Chia sẻ với giáo viên khác"}</MenuItem> : null}
        {own ? <MenuItem onClick={act(c.setExerciseToDelete)} sx={{ color: "error.main" }}>Xoá bài</MenuItem> : null}
      </Menu>
      {previewing && c.selectedExercise ? <QuestionViewer controller={c} onAssign={onAssign} onClose={() => setPreviewing(false)} /> : null}
      <CreateExerciseDialog
        initialExercise={c.exerciseToEdit}
        onClose={() => {
          c.setCreateDialogOpen(false);
          c.setExerciseToEdit(null);
        }}
        onSubmit={c.addExercise}
        onUpdate={c.updateExercise}
        open={c.createDialogOpen}
      />
      <ErgConfirmDialog
        confirmLabel="Xoá bài"
        description={`Xoá «${c.exerciseToDelete?.title ?? ""}» khỏi kho của bạn. Bài đã giao cho lớp vẫn giữ nguyên, học sinh vẫn làm và xem điểm được.`}
        destructive
        loading={c.saving}
        onCancel={() => c.setExerciseToDelete(null)}
        onConfirm={() => void c.deleteExercise()}
        open={Boolean(c.exerciseToDelete)}
        title="Xoá bài này?"
      />
    </TeacherPageFrame>
  );
}

/** Mounted only when opened, so the page does not load the whole question bank up front. */
function QuestionViewer({ controller, onAssign, onClose }: { controller: ExerciseBankController; onAssign: (exerciseTitle: string) => void; onClose: () => void }) {
  const { data } = useAllQuestionBankQuestionsQuery();
  const questions = useMemo(() => selectExerciseQuestions(controller.selectedExercise, data?.questions ?? []), [controller.selectedExercise, data]);
  return <ExerciseQuestionDetailDialog exercise={controller.selectedExercise} onAssign={onAssign} onClose={onClose} onEdit={controller.openEditDialog} open questions={questions} />;
}
