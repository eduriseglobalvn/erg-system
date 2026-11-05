import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { alpha, type SxProps, type Theme } from "@mui/material/styles";
import { useI18n } from "@/platform/i18n";

type RecentServerDraft = { id: string; title: string; questionCount?: number | null };

const bannerSx = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  borderBottom: 1,
  borderColor: "divider",
  bgcolor: (theme) => alpha(theme.palette.info.main, 0.08),
  color: "info.dark",
  px: 3,
  py: 1,
  typography: "caption",
} satisfies SxProps<Theme>;

export function QuizEditorWorkspaceBanners({
  importNoticeCount,
  openedQuizId,
  openedQuizTitle,
  openedQuestionCount,
  recentServerDraft,
  onCreateNewQuiz,
  onOpenRecentDraft,
}: {
  importNoticeCount: number;
  openedQuizId: string;
  openedQuizTitle: string;
  openedQuestionCount: number;
  recentServerDraft: RecentServerDraft | null;
  onCreateNewQuiz: () => void;
  onOpenRecentDraft: (quizId: string) => void;
}) {
  const { t } = useI18n();

  return (
    <>
      {importNoticeCount > 0 ? (
        <Box sx={{ borderBottom: 1, borderColor: "divider", bgcolor: (theme) => alpha(theme.palette.warning.main, 0.08), color: "warning.dark", px: 3, py: 1.5, typography: "body2" }}>
          {t("sidebar.questionBank")}: {importNoticeCount} {t("common.questions").toLowerCase()} đã được đưa vào đề nháp hiện tại.
        </Box>
      ) : null}

      {openedQuizId ? (
        <Box sx={bannerSx}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Box component="span" sx={{ fontWeight: "fontWeightMedium" }}>💡 Bản nháp máy chủ đang mở:</Box>
            <span>"{openedQuizTitle}" ({openedQuestionCount} câu hỏi)</span>
          </Box>
          <Button type="button" variant="outlined" size="small" onClick={onCreateNewQuiz}>
            + Tạo bài kiểm tra mới
          </Button>
        </Box>
      ) : recentServerDraft ? (
        <Box sx={bannerSx}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Box component="span" sx={{ fontWeight: "fontWeightMedium" }}>💡 Bản nháp gần nhất trên máy chủ:</Box>
            <span>"{recentServerDraft.title}" ({recentServerDraft.questionCount || 0} câu hỏi)</span>
          </Box>
          <Button type="button" variant="contained" size="small" onClick={() => onOpenRecentDraft(recentServerDraft.id)}>
            Mở bản nháp này
          </Button>
        </Box>
      ) : null}
    </>
  );
}
