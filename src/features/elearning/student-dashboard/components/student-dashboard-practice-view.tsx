import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import SchoolOutlined from "@mui/icons-material/SchoolOutlined";
import Box from "@mui/material/Box";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgErrorState, ErgLoadingSkeleton } from "@/components/erg-mui/erg-feedback";
import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";
import { formatViNumber } from "@/domain/student-tier/tiers";
import { StudentQuizSession } from "@/features/elearning/student-dashboard/components/student-dashboard-quiz-session";
import type { DashboardCopy } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import { practiceQuizTitle, practiceTopicLabel } from "@/features/elearning/student-dashboard/utils/practice-topic";
import { loadSelfPracticePartQuestionIds, studentRankKeys, type SelfPracticeQuiz } from "@/features/elearning/student-tier/api/student-tier-api";
import { useSelfPracticeCatalog } from "@/features/elearning/student-tier/components/use-student-tier";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const ALL = "__all__";
const OTHER = "Khác";

export type PracticeSelection = { quiz: SelfPracticeQuiz; part: number };

/** Keeps the server's order (subject, Module, topic, title) while grouping. */
function groupBy<T>(items: readonly T[], key: (item: T) => string) {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
  return [...groups.entries()];
}

type PracticePart = SelfPracticeQuiz["parts"][number];

/** One part: its button, the runs and best score of this week, and the XP it still gives before Monday. */
export function PracticePartRow({ part, total, onStart }: { part: PracticePart; total: number; onStart: () => void }) {
  const done = part.weekXpLeft <= 0;
  const best = part.bestPercent == null ? "" : ` · cao nhất ${Math.round(part.bestPercent)}%`;
  return (
    <Box sx={{ alignItems: { sm: "center" }, display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: { xs: 0.5, sm: 1.5 } }}>
      <ErgButton aria-label={`Ôn phần ${part.part}/${total}, ${part.questionCount} câu`} onClick={onStart} size="small" sx={{ alignSelf: { xs: "flex-start", sm: "center" }, flexShrink: 0 }} variant="outlined">{`Phần ${part.part}/${total}`}</ErgButton>
      <Box sx={{ minWidth: 0 }}>
        <Typography component="p" sx={{ color: done ? "text.secondary" : t.color.success, fontWeight: "fontWeightMedium" }} variant="body2">
          {done ? `Đã nhận đủ ${formatViNumber(part.weekXpMax)} XP tuần này. Thứ Hai có XP lại.` : `Còn ${formatViNumber(part.weekXpLeft)} / ${formatViNumber(part.weekXpMax)} XP tuần này`}
        </Typography>
        <Typography color="text.secondary" component="p" variant="caption">{part.runsThisWeek ? `Đã ôn ${part.runsThisWeek} lần tuần này${best}` : "Tuần này chưa ôn"}</Typography>
      </Box>
    </Box>
  );
}

/** "Tự ôn" (BUG-035): the curriculum quizzes of the student's class, by Module and topic, each split into parts of at most 30 questions. */
export function PracticeView({ accountId, mobile, onStart }: { accountId: string; mobile: boolean; onStart: (selection: PracticeSelection) => void }) {
  const catalog = useSelfPracticeCatalog(accountId);
  const [subject, setSubject] = useState(ALL);
  const quizzes = useMemo(() => catalog.data?.quizzes ?? [], [catalog.data]);
  const subjects = useMemo(() => [...new Set(quizzes.map((quiz) => quiz.subjectName || OTHER))], [quizzes]);
  const shown = subject === ALL ? quizzes : quizzes.filter((quiz) => (quiz.subjectName || OTHER) === subject);
  const data = catalog.data;
  const remaining = data ? Math.max(0, data.dailyCap - data.earnedToday) : 0;

  return (
    <Stack spacing={mobile ? 2 : 3}>
      <Box>
        <Typography component="h1" sx={mobile ? undefined : t.type.pageTitle} variant="h1">Tự ôn</Typography>
        <Typography color="text.secondary" sx={{ ...t.type.pageLead, mt: 0.5 }}>
          {/* Phones get the short line, so the first part to practise is on the first screen; the full rules are on «Rank». */}
          {data && !mobile ? `Ôn theo Module và chủ đề, giữ điểm cao nhất. Mỗi Module có 1.500 XP, chia cho các chủ đề theo số câu; XP = % câu đúng × XP chủ đề, làm lại chỉ cộng phần cao hơn. Từ 28/12/2026, lần đầu đúng 100% trong tuần được thưởng thêm trọn XP của phần đó. Ôn bao nhiêu lần cũng được, mỗi phần ghi rõ còn bao nhiêu XP trong tuần; thứ Hai hằng tuần tính lại từ đầu.` : "Ôn theo Module và chủ đề, làm lại bao nhiêu lần cũng được, giữ điểm cao nhất."}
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
            {remaining > 0 ? `Còn ${remaining} XP hôm nay. Sang ngày mới được tính lại từ đầu.` : "Đã đủ XP tự ôn hôm nay. Em vẫn ôn tiếp được, mai sẽ được cộng XP lại."}
          </Typography>
        </Box>
      ) : null}
      {catalog.isPending ? (
        <ErgLoadingSkeleton rows={4} />
      ) : catalog.isError ? (
        <ErgErrorState action={<ErgButton onClick={() => void catalog.refetch()} variant="outlined">Thử lại</ErgButton>} description="Vui lòng thử lại sau." title="Không tải được danh sách bài ôn" />
      ) : quizzes.length === 0 ? (
        <ErgEmptyState description="Khi chương trình học của lớp có bài luyện tập, bài đó sẽ có ở đây để em ôn." icon={<SchoolOutlined />} title="Chưa có bài để ôn" />
      ) : (
        <>
          {subjects.length > 1 ? (
            <Tabs aria-label="Lọc theo môn" onChange={(_, value: string) => setSubject(value)} scrollButtons={false} sx={ergChipTabsSx} value={subject} variant="scrollable">
              <Tab label="Tất cả" value={ALL} />
              {subjects.map((name) => <Tab key={name} label={name} value={name} />)}
            </Tabs>
          ) : null}
          {groupBy(shown, (quiz) => [quiz.subjectName || OTHER, quiz.levelName || OTHER].join(" · ")).map(([module, moduleQuizzes]) => (
            <Box component="section" key={module}>
              <Typography component="h2" sx={{ mb: 1 }} variant="subtitle1">{subject === ALL ? module : moduleQuizzes[0]?.levelName || OTHER}</Typography>
              <Stack spacing={1.5}>
                {groupBy(moduleQuizzes, practiceTopicLabel).map(([topic, topicQuizzes]) => (
                  <Box key={topic} sx={{ bgcolor: t.color.surface, border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, overflow: "hidden" }}>
                    <Typography component="h3" sx={{ bgcolor: t.color.surfaceMuted, px: 2, py: 1 }} variant="subtitle2">{topic}</Typography>
                    {topicQuizzes.map((quiz) => (
                      <Box key={quiz.quizId} sx={{ borderTop: 1, borderColor: "divider", px: 2, py: 1.5 }}>
                        {practiceQuizTitle(quiz) ? <Typography noWrap variant="body2">{practiceQuizTitle(quiz)}</Typography> : null}
                        <Typography color="text.secondary" component="p" variant="caption">{`${quiz.questionCount} câu`}</Typography>
                        <Stack spacing={1} sx={{ mt: 1 }}>
                          {quiz.parts.map((part) => <PracticePartRow key={part.part} part={part} total={quiz.parts.length} onStart={() => onStart({ part: part.part, quiz })} />)}
                        </Stack>
                      </Box>
                    ))}
                  </Box>
                ))}
              </Stack>
            </Box>
          ))}
        </>
      )}
    </Stack>
  );
}

/** The player without an assignment, on one part; leaving it refreshes today's XP, the best scores and the rank. */
export function StudentPracticeSession({ accountId, copy, selection, runtimePortal, onBack }: { accountId: string; copy: DashboardCopy; selection: PracticeSelection; runtimePortal: "lms" | "elearning"; onBack: () => void }) {
  const { quiz, part } = selection;
  const queryClient = useQueryClient();
  const questionIds = useQuery({
    queryKey: studentRankKeys.selfPracticePart(accountId, quiz.quizId, part),
    queryFn: ({ signal }) => loadSelfPracticePartQuestionIds(quiz.quizId, part, signal),
  });
  const practicePart = useMemo(() => (questionIds.data ? { part, questionIds: questionIds.data } : undefined), [part, questionIds.data]);
  const close = () => { onBack(); void queryClient.invalidateQueries({ queryKey: studentRankKeys.root }); };
  if (questionIds.isPending) return <Box sx={{ p: 3 }}><ErgLoadingSkeleton rows={4} /></Box>;
  if (!practicePart || practicePart.questionIds.length === 0) {
    return (
      <Box sx={{ p: 3 }}>
        <ErgErrorState action={<ErgButton onClick={onBack} variant="outlined">Quay lại</ErgButton>} description="Bài này không còn mở để tự ôn hoặc chưa tải được. Vui lòng thử lại sau." title="Không mở được phần ôn" />
      </Box>
    );
  }
  const total = quiz.parts.length;
  const title = `${practiceQuizTitle(quiz) ?? practiceTopicLabel(quiz)}${total > 1 ? ` · Phần ${part}/${total}` : ""}`;
  return <StudentQuizSession assignment={{ dueLabel: "", quizId: quiz.quizId, subjectLabel: quiz.subjectName ?? undefined, title }} copy={copy} practicePart={practicePart} runtimePortal={runtimePortal} onBack={close} />;
}
