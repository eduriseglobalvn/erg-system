import { useMemo, useState, type ComponentProps } from "react";
import { useQueryClient } from "@tanstack/react-query";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import SchoolOutlined from "@mui/icons-material/SchoolOutlined";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgErrorState, ErgLoadingSkeleton } from "@/components/erg-mui/erg-feedback";
import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";
import { StudentQuizSession } from "@/features/elearning/student-dashboard/components/student-dashboard-quiz-session";
import type { DashboardCopy } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import { studentRankKeys, type SelfPracticeQuiz } from "@/features/elearning/student-tier/api/student-tier-api";
import { useSelfPracticeCatalog } from "@/features/elearning/student-tier/components/use-student-tier";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const ALL = "__all__";

/** "Tự ôn" (BUG-016): any quiz the student's classes were given, practised at will for XP per correct answer, capped per day. */
export function PracticeView({ accountId, mobile, onStart }: { accountId: string; mobile: boolean; onStart: (quiz: SelfPracticeQuiz) => void }) {
  const catalog = useSelfPracticeCatalog(accountId);
  const [subject, setSubject] = useState(ALL);
  const quizzes = useMemo(() => catalog.data?.quizzes ?? [], [catalog.data]);
  const subjects = useMemo(() => [...new Set(quizzes.map((quiz) => quiz.subjectName || "Khác"))], [quizzes]);
  const shown = subject === ALL ? quizzes : quizzes.filter((quiz) => (quiz.subjectName || "Khác") === subject);
  const data = catalog.data;
  const capped = data ? data.earnedToday >= data.dailyCap : false;

  return (
    <Stack spacing={mobile ? 2 : 3}>
      <Box>
        <Typography component="h1" sx={mobile ? undefined : t.type.pageTitle} variant="h1">Tự ôn</Typography>
        <Typography color="text.secondary" sx={{ ...t.type.pageLead, mt: 0.5 }}>
          {data ? `Chọn bài bất kỳ để ôn, làm lại bao nhiêu lần cũng được. Mỗi câu đúng +${data.xpPerCorrect} XP.` : "Chọn bài bất kỳ để ôn, làm lại bao nhiêu lần cũng được."}
        </Typography>
      </Box>
      {data ? (
        <Box data-design="practice-daily-xp" sx={{ bgcolor: t.color.surface, border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, p: 2 }}>
          <Box sx={{ alignItems: "baseline", display: "flex", gap: 1, justifyContent: "space-between", mb: 1 }}>
            <Typography variant="subtitle2">XP tự ôn hôm nay</Typography>
            <Typography sx={{ fontWeight: "fontWeightBold" }} variant="subtitle2">{`${data.earnedToday}/${data.dailyCap} XP`}</Typography>
          </Box>
          <LinearProgress aria-label="XP tự ôn hôm nay" sx={{ borderRadius: `${t.radius.chip}px`, height: 8 }} value={Math.min(100, (data.earnedToday / Math.max(1, data.dailyCap)) * 100)} variant="determinate" />
          <Typography color="text.secondary" sx={{ mt: 1 }} variant="caption" component="p">
            {capped ? "Đã đủ XP tự ôn hôm nay. Em vẫn ôn tiếp được, mai sẽ được cộng XP lại." : "Giới hạn tính theo ngày, rank càng cao mỗi câu đúng càng nhiều XP."}
          </Typography>
        </Box>
      ) : null}
      {catalog.isPending ? (
        <ErgLoadingSkeleton rows={4} />
      ) : catalog.isError ? (
        <ErgErrorState action={<ErgButton onClick={() => void catalog.refetch()} variant="outlined">Thử lại</ErgButton>} description="Vui lòng thử lại sau." title="Không tải được danh sách bài ôn" />
      ) : quizzes.length === 0 ? (
        <ErgEmptyState description="Khi giáo viên giao bài cho lớp, bài đó sẽ có ở đây để em ôn lại." icon={<SchoolOutlined />} title="Chưa có bài để ôn" />
      ) : (
        <>
          {subjects.length > 1 ? (
            <Tabs aria-label="Lọc theo môn" onChange={(_, value: string) => setSubject(value)} scrollButtons={false} sx={ergChipTabsSx} value={subject} variant="scrollable">
              <Tab label="Tất cả" value={ALL} />
              {subjects.map((name) => <Tab key={name} label={name} value={name} />)}
            </Tabs>
          ) : null}
          <Box sx={{ bgcolor: t.color.surface, border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, overflow: "hidden" }}>
            {shown.map((quiz, index) => (
              <ButtonBase
                key={quiz.quizId}
                onClick={() => onStart(quiz)}
                sx={{ alignItems: "center", borderTop: index ? 1 : 0, borderColor: "divider", display: "flex", gap: 1.5, px: 2, py: 1.5, textAlign: "left", width: "100%", "&:hover": { bgcolor: t.color.surfaceMuted } }}
              >
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography noWrap variant="subtitle2">{quiz.title ?? "Bài ôn"}</Typography>
                  <Typography color="text.secondary" noWrap variant="caption" component="p">
                    {[quiz.subjectName, quiz.topicName, `${quiz.questionCount} câu`].filter(Boolean).join(" · ")}
                  </Typography>
                </Box>
                <Typography color="primary" sx={{ fontWeight: "fontWeightBold" }} variant="caption">Ôn</Typography>
                <ChevronRightRounded color="action" />
              </ButtonBase>
            ))}
          </Box>
        </>
      )}
    </Stack>
  );
}

/** The player without an assignment; leaving it refreshes today's XP and the rank. */
export function StudentPracticeSession({ copy, quiz, runtimePortal, student, onBack }: { copy: DashboardCopy; quiz: SelfPracticeQuiz; runtimePortal: "lms" | "elearning"; student?: ComponentProps<typeof StudentQuizSession>["student"]; onBack: () => void }) {
  const queryClient = useQueryClient();
  const close = () => { onBack(); void queryClient.invalidateQueries({ queryKey: studentRankKeys.root }); };
  return <StudentQuizSession assignment={{ dueLabel: "", quizId: quiz.quizId, subjectLabel: quiz.subjectName ?? undefined, title: quiz.title ?? "Bài ôn" }} copy={copy} runtimePortal={runtimePortal} student={student} onBack={close} />;
}
