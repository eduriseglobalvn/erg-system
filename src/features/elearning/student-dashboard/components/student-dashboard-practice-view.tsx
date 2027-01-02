import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import SchoolOutlined from "@mui/icons-material/SchoolOutlined";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgErrorState, ErgLoadingSkeleton } from "@/components/erg-mui/erg-feedback";
import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";
import { formatViNumber } from "@/domain/student-tier/tiers";
import { Pill, ProgressBar } from "@/features/elearning/student-dashboard/components/student-assignment-parts";
import { StudentQuizSession } from "@/features/elearning/student-dashboard/components/student-dashboard-quiz-session";
import type { DashboardCopy } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import { practiceQuizTitle, practiceTopicLabel } from "@/features/elearning/student-dashboard/utils/practice-topic";
import { loadSelfPracticePartQuestionIds, studentRankKeys, type SelfPracticeQuiz } from "@/features/elearning/student-tier/api/student-tier-api";
import { useSelfPracticeCatalog } from "@/features/elearning/student-tier/components/use-student-tier";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const ALL = "__all__";
const OTHER = "Khác";

const XP_RULES = [
  "Mỗi Module có 1.500 XP, chia cho các chủ đề theo số câu. XP = % câu đúng × XP chủ đề.",
  "Làm lại chỉ cộng phần cao hơn điểm tốt nhất trong tuần.",
  "Lần đầu đúng 100% trong tuần được thưởng thêm trọn XP của phần đó.",
  "Thứ Hai hằng tuần tính lại từ đầu.",
] as const;

export type PracticeSelection = { quiz: SelfPracticeQuiz; part: number };

/** Keeps the server's order (subject, Module, topic, title) while grouping. */
function groupBy<T>(items: readonly T[], key: (item: T) => string) {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
  return [...groups.entries()];
}

type PracticePart = SelfPracticeQuiz["parts"][number];

/** One part, pressed anywhere to practise it: the XP it still gives before Monday, the best score and the runs of this week. */
export function PracticePartTile({ part, total, onStart }: { part: PracticePart; total: number; onStart: () => void }) {
  const done = part.weekXpLeft <= 0;
  const best = part.bestPercent == null ? null : Math.round(part.bestPercent);
  return (
    <ButtonBase aria-label={`Ôn phần ${part.part}/${total}, ${part.questionCount} câu`} data-design="practice-part" onClick={onStart} sx={{ border: 1, borderColor: "divider", borderRadius: `${t.radius.control}px`, display: "grid", gap: 1, gridTemplateColumns: "minmax(0, 1fr)", justifyItems: "stretch", p: 1.5, textAlign: "left", width: "100%", "&:hover": { bgcolor: t.color.surfaceMuted, borderColor: "primary.main" } }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1, justifyContent: "space-between" }}>
        <Typography component="span" variant="subtitle2">{total > 1 ? `Phần ${part.part}/${total}` : `${part.questionCount} câu`}</Typography>
        <Pill tone={done ? "ok" : "info"}>{done ? `Đủ ${formatViNumber(part.weekXpMax)} XP` : `Còn ${formatViNumber(part.weekXpLeft)}/${formatViNumber(part.weekXpMax)} XP`}</Pill>
      </Box>
      <Box sx={{ display: "flex" }}><ProgressBar color={best !== null && best >= 80 ? t.color.success : undefined} label="Điểm cao nhất" percent={best ?? 0} /></Box>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1, justifyContent: "space-between" }}>
        <Typography color="text.secondary" component="span" variant="caption">{part.runsThisWeek ? `Tuần này ôn ${part.runsThisWeek} lần${best === null ? "" : ` · cao nhất ${best}%`}` : "Tuần này chưa ôn"}</Typography>
        <Typography component="span" sx={{ color: "primary.main", whiteSpace: "nowrap" }} variant="subtitle2">{part.runsThisWeek ? "Ôn lại" : "Bắt đầu"}</Typography>
      </Box>
    </ButtonBase>
  );
}

const DAY_RING = 84;

/** Today's XP as a ring, and the rules for who wants them. */
function DailyXp({ cap, earned }: { cap: number; earned: number }) {
  const left = Math.max(0, cap - earned);
  const percent = Math.min(100, (earned / Math.max(1, cap)) * 100);
  return (
    <Box data-design="practice-daily-xp" sx={{ bgcolor: t.color.surface, border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, p: { md: 2.5, xs: 2 } }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 2 }}>
        <Box sx={{ display: "grid", flexShrink: 0, height: DAY_RING, placeItems: "center", position: "relative", width: DAY_RING }}>
          <CircularProgress aria-hidden size={DAY_RING} sx={{ color: t.color.divider, inset: 0, position: "absolute" }} thickness={4} value={100} variant="determinate" />
          <CircularProgress aria-label="XP tự ôn hôm nay" size={DAY_RING} sx={{ inset: 0, position: "absolute", "& .MuiCircularProgress-circle": { strokeLinecap: "round" } }} thickness={4} value={percent} variant="determinate" />
          <Box sx={{ textAlign: "center" }}>
            <Typography component="p" sx={{ fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }} variant="h6">{formatViNumber(earned)}</Typography>
            <Typography color="text.secondary" component="p" sx={t.type.micro}>{`/${formatViNumber(cap)}`}</Typography>
          </Box>
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h2" variant="subtitle1">{left > 0 ? `Hôm nay còn ${formatViNumber(left)} XP` : "Đã đủ XP tự ôn hôm nay"}</Typography>
          <Typography color="text.secondary" component="p" variant="body2">{left > 0 ? "Sang ngày mới được tính lại từ đầu." : "Em vẫn ôn tiếp được, mai sẽ được cộng XP lại."}</Typography>
        </Box>
      </Box>
      <Box component="details" sx={{ borderColor: "divider", borderTopStyle: "solid", borderTopWidth: 1, mt: 2, pt: 1.5 }}>
        <Box component="summary" sx={{ cursor: "pointer", typography: "subtitle2" }}>XP tự ôn tính thế nào?</Box>
        <Box component="ul" sx={{ color: "text.secondary", display: "grid", gap: 0.5, m: 0, mt: 1, pl: 2.5, typography: "body2" }}>
          {XP_RULES.map((rule) => <li key={rule}>{rule}</li>)}
        </Box>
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

  return (
    <Stack spacing={mobile ? 2 : 3}>
      <Box>
        <Typography component="h1" sx={mobile ? undefined : t.type.pageTitle} variant="h1">Tự ôn</Typography>
        <Typography color="text.secondary" sx={{ ...t.type.pageLead, mt: 0.5 }}>Ôn theo chủ đề, làm lại bao nhiêu lần cũng được, giữ điểm cao nhất.</Typography>
      </Box>
      {data ? <DailyXp cap={data.dailyCap} earned={data.earnedToday} /> : null}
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
              <Box sx={{ alignItems: "start", display: "grid", gap: mobile ? 1.5 : 2, gridTemplateColumns: mobile ? "minmax(0, 1fr)" : { lg: "repeat(2, minmax(0, 1fr))", xs: "minmax(0, 1fr)" } }}>
                {groupBy(moduleQuizzes, practiceTopicLabel).map(([topic, topicQuizzes]) => (
                  <Box key={topic} sx={{ bgcolor: t.color.surface, border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, display: "grid", gap: 1.5, gridTemplateColumns: "minmax(0, 1fr)", p: 2 }}>
                    <Box sx={{ alignItems: "center", display: "flex", gap: 1.5 }}>
                      <Box aria-hidden sx={{ alignItems: "center", bgcolor: t.color.primarySofter, borderRadius: `${t.radius.control}px`, color: "primary.dark", display: "flex", flexShrink: 0, height: 40, justifyContent: "center", typography: "subtitle1", width: 40 }}>{topicQuizzes[0]?.topicNumber ?? <SchoolOutlined fontSize="small" />}</Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography component="h3" sx={{ overflowWrap: "anywhere" }} variant="subtitle1">{topic}</Typography>
                        <Typography color="text.secondary" component="p" variant="caption">{`${topicQuizzes.reduce((sum, quiz) => sum + quiz.questionCount, 0)} câu`}</Typography>
                      </Box>
                    </Box>
                    {topicQuizzes.map((quiz) => (
                      <Box key={quiz.quizId}>
                        {practiceQuizTitle(quiz) ? <Typography sx={{ mb: 0.75, overflowWrap: "anywhere" }} variant="body2">{`${practiceQuizTitle(quiz)} · ${quiz.questionCount} câu`}</Typography> : null}
                        <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: mobile ? "minmax(0, 1fr)" : "repeat(auto-fit, minmax(210px, 1fr))" }}>
                          {quiz.parts.map((part) => <PracticePartTile key={part.part} part={part} total={quiz.parts.length} onStart={() => onStart({ part: part.part, quiz })} />)}
                        </Box>
                      </Box>
                    ))}
                  </Box>
                ))}
              </Box>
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
