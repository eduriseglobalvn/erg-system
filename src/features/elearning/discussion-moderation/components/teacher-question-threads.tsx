import ArrowBackIcon from "@mui/icons-material/ArrowBackRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgErrorState, ErgSkeleton, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgPersonAvatar } from "@/components/erg-mui/erg-card-parts";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import {
  answerQuestionThread,
  loadTeacherQuestionThread,
  loadTeacherQuestionThreads,
  teacherQuestionKeys,
} from "@/features/elearning/discussion-moderation/api/teacher-question-threads-api";
import { TeacherPageFrame } from "@/features/lms/components/teacher-page-frame";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const multiline = { overflowWrap: "anywhere", whiteSpace: "pre-wrap" } as const;
const cardSx = { bgcolor: "background.paper", border: 1, borderColor: t.color.border, borderRadius: `${t.radius.card}px`, p: { md: 2.5, xs: 2 } } as const;
const { gcTime, staleTime } = QUERY_POLICIES.realtime;

type QuestionSource = { assignmentTitle: string | null; className: string | null; questionIndex: number };
const sourceLine = (item: QuestionSource) => [item.className, item.assignmentTitle, `Câu ${item.questionIndex}`].filter(Boolean).join(" · ");

function StatusChip({ status }: { status: string }) {
  return status === "ANSWERED" ? <ErgStatusChip label="Đã trả lời" tone="success" /> : <ErgStatusChip label="Chưa trả lời" tone="warning" />;
}

/** Questions students sent privately to this teacher from their Hộp thư; `threadId` is the opened one, "" shows the list. */
export function TeacherQuestionThreads({ onOpen, tabs, threadId }: { onOpen: (threadId: string) => void; tabs?: ReactNode; threadId: string }) {
  return (
    <TeacherPageFrame title="Học sinh hỏi riêng" description="Câu hỏi học sinh gửi riêng cho bạn về một câu trong bài được giao. Danh sách có 50 câu hỏi mới nhất.">
      {tabs}
      {threadId ? (
        <Stack spacing={1.5}>
          <Button onClick={() => onOpen("")} startIcon={<ArrowBackIcon />} sx={{ alignSelf: "flex-start" }} variant="text">Tất cả câu hỏi</Button>
          <QuestionThread key={threadId} threadId={threadId} />
        </Stack>
      ) : <QuestionList onOpen={onOpen} />}
    </TeacherPageFrame>
  );
}

function QuestionList({ onOpen }: { onOpen: (threadId: string) => void }) {
  const threads = useQuery({ gcTime, queryFn: ({ signal }) => loadTeacherQuestionThreads(signal), queryKey: teacherQuestionKeys.all, staleTime });
  if (threads.isPending) return <ErgSkeleton height={200} />;
  if (threads.isError) return <LoadError onRetry={() => void threads.refetch()} />;
  if (!threads.data.length) return <ErgEmptyState title="Chưa có câu hỏi" description="Câu hỏi học sinh gửi từ Hộp thư sẽ hiện ở đây." />;
  return (
    <Stack spacing={2}>
      {threads.data.map((thread) => (
        <ButtonBase key={thread.id} onClick={() => onOpen(thread.id)} sx={{ ...cardSx, display: "block", textAlign: "left", width: "100%", "&:hover": { bgcolor: "action.hover" } }}>
          <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5 }}>
            <ErgPersonAvatar name={thread.studentName || "Học Sinh"} size={40} />
            <Box sx={{ flex: "1 1 140px", minWidth: 0 }}>
              <Typography noWrap variant="subtitle2">{thread.studentName || "Học sinh"}</Typography>
              <Typography color="textSecondary" component="p" variant="caption">{formatDateTimeVi(thread.lastMessageAt)}</Typography>
            </Box>
            <StatusChip status={thread.status} />
          </Box>
          <Typography noWrap sx={{ mt: 1.25 }} variant="subtitle1">{thread.lastMessagePreview}</Typography>
          <Typography color="textSecondary" noWrap variant="body2">{sourceLine(thread)}</Typography>
        </ButtonBase>
      ))}
    </Stack>
  );
}

function QuestionThread({ threadId }: { threadId: string }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const query = useQuery({ gcTime, queryFn: ({ signal }) => loadTeacherQuestionThread(threadId, signal), queryKey: teacherQuestionKeys.detail(threadId), staleTime });
  const answer = useMutation({
    meta: { silent: true }, // the form says it below the box, where the typed text still is
    mutationFn: (message: string) => answerQuestionThread(threadId, message),
    onSuccess: async () => {
      setDraft("");
      await queryClient.invalidateQueries({ queryKey: teacherQuestionKeys.all });
    },
  });
  if (query.isPending) return <ErgSkeleton height={240} />;
  if (query.isError) return <LoadError onRetry={() => void query.refetch()} />;
  const thread = query.data;
  const facts = [["Đề bài", thread.questionPrompt], ["Học sinh trả lời", thread.studentAnswerText], ["Đáp án", thread.correctAnswerText]].filter(([, value]) => value);
  return (
    <Box component="article" sx={cardSx}>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
        <Typography component="h2" variant="subtitle1">{thread.studentName || "Học sinh"}</Typography>
        <StatusChip status={thread.status} />
      </Box>
      <Typography color="textSecondary" variant="body2">{sourceLine(thread)}</Typography>
      {facts.map(([label, value]) => <Typography key={label} sx={{ ...multiline, mt: 0.5 }} variant="body2">{`${label}: ${value}`}</Typography>)}
      {thread.messages.map((message) => (
        <Box key={message.id} sx={{ borderLeft: 2, borderLeftColor: message.senderRole === "TEACHER" ? "primary.main" : t.color.border, mt: 1.5, pl: 1.5 }}>
          <Typography color="textSecondary" variant="caption">{`${message.senderName || "Không rõ tên"}${message.senderRole === "TEACHER" ? " (giáo viên)" : ""} · ${formatDateTimeVi(message.createdAt)}`}</Typography>
          <Typography sx={multiline} variant="body2">{message.body}</Typography>
        </Box>
      ))}
      <Box component="form" onSubmit={(event) => { event.preventDefault(); if (draft.trim() && !answer.isPending) answer.mutate(draft.trim()); }} sx={{ mt: 2 }}>
        <ErgTextField label="Câu trả lời" maxRows={8} minRows={2} multiline onChange={(event) => setDraft(event.target.value)} slotProps={{ htmlInput: { maxLength: 4000 } }} value={draft} />
        {answer.isError ? <Typography color="error" role="alert" sx={{ mt: 0.5 }} variant="body2">Chưa gửi được câu trả lời. Nội dung vẫn còn trong ô, kiểm tra mạng rồi bấm Gửi lại.</Typography> : null}
        <ErgButton disabled={!draft.trim()} loading={answer.isPending} sx={{ mt: 1 }} type="submit">Gửi</ErgButton>
      </Box>
    </Box>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return <ErgErrorState title="Không tải được câu hỏi" description="Kiểm tra mạng rồi thử lại." action={<Button onClick={onRetry} variant="outlined">Thử lại</Button>} />;
}
