import { useMemo, useState } from "react";
import FilterListIcon from "@mui/icons-material/FilterList";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";

import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { formatDateVi } from "@/domain/formatters/format-date";
import { OpenGameButton } from "@/features/games/teacher/open-game-button";
import {
  allExerciseFilter,
  chipPropsForTone,
  difficultyLabels,
  statusLabels,
  statusTones,
  type ExerciseStatus,
  typeLabels,
} from "./exercise-bank-model";
import type { ExerciseBankController } from "./use-exercise-bank-controller";
import { CreateExerciseDialog } from "./create-exercise-dialog";
import { ExerciseSharingSwitch } from "./exercise-sharing-switch";
import { ExerciseQuestionDetailDialog } from "./exercise-question-detail-dialog";
import { ExerciseFilterSelects } from "./desktop-view/exercise-list-toolbar";
import { selectExerciseQuestions } from "./desktop-view/select-exercise-questions";
import { useAllQuestionBankQuestionsQuery } from "@/features/question-bank/api/question-bank-query";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ergMobileDockAnchor } from "@/components/portal/erg-mobile-dock";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

export function MobileExerciseBankView({
  controller,
  onAssign,
  onOpenPortable,
}: {
  controller: ExerciseBankController;
  onAssign: (exerciseTitle: string) => void;
  onOpenPortable?: () => void;
}) {
  const statusTabs: Array<{ id: ExerciseStatus | typeof allExerciseFilter; label: string }> = [
    { id: "published", label: "Xuất bản" },
    { id: allExerciseFilter, label: "Tất cả" },
    { id: "draft", label: "Nháp" },
    { id: "archived", label: "Lưu trữ" },
  ];
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [questionsOpen, setQuestionsOpen] = useState(false);
  // The whole bank at once made scrolling stutter on a phone.
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  return (
    <Box sx={{ minHeight: "100%", bgcolor: "background.default", px: 1.5, pb: 2, pt: 1.5, color: "text.primary" }}>
      {/* Design N9: plain title, search and one scrolling chip row; no hero card. */}
      <Box component="section">
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
          <Typography variant="h1">Kho luyện tập</Typography>
          <Button variant="outlined" size="small" onClick={controller.openCreateDialog} sx={{ flexShrink: 0, minHeight: 36 }}>Tạo bài mới</Button>
        </Box>
        <Typography variant="caption" component="p" sx={{ mt: 0.25, color: "text.secondary" }}>{controller.filteredExercises.length} bài phù hợp bộ lọc</Typography>
        <ErgSearchField
          value={controller.searchTerm}
          onChange={(event) => controller.setSearchTerm(event.target.value)}
          placeholder="Tìm theo bài, môn, tag"
          sx={{ mt: 1.5, "& .MuiOutlinedInput-root": { bgcolor: "background.paper", height: 46 } }}
        />
        <Box sx={{ mt: 1.5, display: "flex", gap: 1, overflowX: "auto", pb: 0.5, scrollbarWidth: "none" }}>
          {statusTabs.map((tab) => {
            const active = controller.statusFilter === tab.id;
            return (
              <Button
                key={tab.id}
                variant="outlined"
                onClick={() => controller.setStatusFilter(tab.id)}
                sx={{
                  height: 36,
                  flexShrink: 0,
                  borderRadius: 999,
                  px: 2,
                  borderColor: active ? "primary.main" : "divider",
                  bgcolor: active ? "info.light" : "background.paper",
                  color: active ? "primary.main" : "text.secondary",
                  fontWeight: "fontWeightBold",
                }}
              >
                {tab.label}
              </Button>
            );
          })}
          <Button
            variant="outlined"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((open) => !open)}
            startIcon={<FilterListIcon fontSize="small" />}
            sx={{ flexShrink: 0, height: 36, borderRadius: 999, px: 2, borderColor: filtersOpen ? "primary.main" : "divider", color: filtersOpen ? "primary.main" : "text.secondary", fontWeight: "fontWeightBold" }}
          >
            Bộ lọc
          </Button>
          {onOpenPortable ? (
            <Button variant="outlined" onClick={onOpenPortable} sx={{ flexShrink: 0, height: 36, borderRadius: 999, px: 2, borderColor: "divider", color: "text.secondary", fontWeight: "fontWeightBold" }}>
              Gói offline
            </Button>
          ) : null}
        </Box>
        {filtersOpen ? <Box sx={{ mt: 1 }}><ExerciseFilterSelects controller={controller} /></Box> : null}
      </Box>

      <Box sx={{ mt: 1.5, display: "grid", gap: 1.5 }}>
        {controller.filteredExercises.slice(0, visibleCount).map((exercise) => (
          <Paper component="article" key={exercise.id} variant="outlined" sx={{ ...cardSx, p: 2 }}>
            <ButtonBase onClick={() => controller.setSelectedExerciseId(exercise.id)} sx={{ display: "block", width: "100%", textAlign: "left" }}>
              <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 1.5 }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle1" component="h2" sx={lineClamp2Sx}>{exercise.title}</Typography>
                  <Typography variant="caption" component="p" sx={{ mt: 0.25, color: "text.secondary" }}>{exercise.subject} · {exercise.level}</Typography>
                </Box>
                <Chip label={statusLabels[exercise.status]} size="small" {...chipPropsForTone(statusTones[exercise.status])} sx={{ flexShrink: 0, textTransform: "none", letterSpacing: "normal" }} />
              </Box>
              <Typography variant="caption" component="p" sx={{ mt: 1, color: "text.secondary" }}>
                {[typeLabels[exercise.type], difficultyLabels[exercise.difficulty], `${exercise.questionCount} câu`, formatDateVi(exercise.updatedAt) && `Cập nhật ${formatDateVi(exercise.updatedAt)}`].filter(Boolean).join(" · ")}
              </Typography>
            </ButtonBase>
            <Box sx={{ mt: 1.5, display: "flex", gap: 0.5, justifyContent: "flex-end" }}>
              <Button variant="text" size="small" startIcon={<VisibilityOutlinedIcon fontSize="small" />} onClick={() => controller.setSelectedExerciseId(exercise.id)} sx={{ color: "primary.main", minHeight: 36 }}>
                Xem trước
              </Button>
              <Button variant="outlined" size="small" startIcon={<SendOutlinedIcon fontSize="small" />} onClick={() => onAssign(exercise.title)} sx={{ minHeight: 36 }}>
                Giao
              </Button>
              {exercise.status === "published" ? <OpenGameButton quizId={exercise.id} /> : null}
            </Box>
          </Paper>
        ))}

        {controller.filteredExercises.length > visibleCount ? (
          <Button variant="text" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)} sx={{ minHeight: 44 }}>
            Xem thêm {Math.min(PAGE_SIZE, controller.filteredExercises.length - visibleCount)} bài
          </Button>
        ) : null}

        {controller.filteredExercises.length === 0 ? (
          <ErgEmptyState
            title={controller.items.length === 0 ? "Chưa có bài tập nào" : "Không có bài phù hợp"}
            description={controller.items.length === 0 ? "Tạo bài mới, hoặc nhờ quản trị viên xuất bản bài cho trường của bạn." : "Thử đổi từ khoá hoặc xoá bộ lọc để xem lại kho bài."}
            action={controller.items.length === 0 ? undefined : <Button variant="outlined" onClick={controller.clearFilters} sx={{ height: 44, px: 2.5 }}>Xoá lọc</Button>}
          />
        ) : null}
      </Box>

      {controller.selectedExerciseId && controller.selectedExercise ? (
        <Box sx={{ position: "fixed", insetInline: 0, bottom: ergMobileDockAnchor(), zIndex: 50, px: 1.5 }}>
          <Paper variant="outlined" sx={{ ...cardSx, p: 2, boxShadow: 8 }}>
            <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 1.5 }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle2" sx={lineClamp2Sx}>{controller.selectedExercise.title}</Typography>
                <Typography variant="caption" component="div" sx={{ mt: 0.5, color: "text.secondary", fontWeight: "fontWeightBold" }}>
                  {controller.selectedExercise.subject} · {controller.selectedExercise.questionCount} câu
                </Typography>
              </Box>
              <Button variant="text" size="small" onClick={() => controller.setSelectedExerciseId("")} sx={{ height: 36, borderRadius: 999, px: 1.5, bgcolor: "action.hover", color: "text.secondary" }}>
                Đóng
              </Button>
            </Box>
            <Button variant="contained" fullWidth startIcon={<SendOutlinedIcon fontSize="small" />} onClick={() => onAssign(controller.selectedExercise.title)} sx={{ mt: 1.5, height: 44, borderRadius: 2 }}>
              Giao bài tập này
            </Button>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mt: 1 }}>
              <Button variant="text" size="small" disabled={controller.saving} onClick={() => void controller.duplicateExercise(controller.selectedExercise.id)} sx={{ minHeight: 36 }}>Nhân bản</Button>
              <Button variant="text" size="small" onClick={() => setQuestionsOpen(true)} sx={{ minHeight: 36 }}>Xem câu hỏi</Button>
              <Button variant="text" size="small" onClick={() => controller.openEditDialog(controller.selectedExercise)} sx={{ minHeight: 36 }}>Sửa</Button>
              {controller.selectedExercise.source === "teacher" ? (
                <Button variant="text" size="small" color="error" onClick={() => controller.setExerciseToDelete(controller.selectedExercise)} sx={{ minHeight: 36 }}>Xoá</Button>
              ) : null}
            </Box>
            <ExerciseSharingSwitch controller={controller} exercise={controller.selectedExercise} />
          </Paper>
        </Box>
      ) : null}

      {questionsOpen ? <MobileQuestionViewer controller={controller} onAssign={onAssign} onClose={() => setQuestionsOpen(false)} /> : null}
      <CreateExerciseDialog
        open={controller.createDialogOpen}
        onClose={() => {
          controller.setCreateDialogOpen(false);
          controller.setExerciseToEdit(null);
        }}
        onSubmit={controller.addExercise}
        initialExercise={controller.exerciseToEdit}
        onUpdate={controller.updateExercise}
      />
      <ErgConfirmDialog
        confirmLabel="Xoá bài"
        description={`Xoá «${controller.exerciseToDelete?.title ?? ""}» khỏi kho của bạn. Bài đã giao cho lớp vẫn giữ nguyên, học sinh vẫn làm và xem điểm được.`}
        destructive
        loading={controller.saving}
        onCancel={() => controller.setExerciseToDelete(null)}
        onConfirm={() => void controller.deleteExercise()}
        open={Boolean(controller.exerciseToDelete)}
        title="Xoá bài này?"
      />
    </Box>
  );
}

/** The desktop question viewer; mounted only when opened so a phone does not load the whole question bank up front. */
function MobileQuestionViewer({ controller, onAssign, onClose }: { controller: ExerciseBankController; onAssign: (exerciseTitle: string) => void; onClose: () => void }) {
  const { data } = useAllQuestionBankQuestionsQuery();
  const questions = useMemo(() => selectExerciseQuestions(controller.selectedExercise, data?.questions ?? []), [controller.selectedExercise, data]);
  return <ExerciseQuestionDetailDialog exercise={controller.selectedExercise} onAssign={onAssign} onClose={onClose} onEdit={controller.openEditDialog} open questions={questions} />;
}

const PAGE_SIZE = 20;
// Cards are border-only (CLAUDE.md); radius.card = 14.
const cardSx = { borderRadius: `${ergEnterpriseTokens.radius.card}px`, bgcolor: "background.paper", boxShadow: "none" } as const;
const lineClamp2Sx = { display: "-webkit-box", overflow: "hidden", WebkitBoxOrient: "vertical", WebkitLineClamp: 2 } as const;
