import { Fragment, useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { formatDateTimeVi, formatDateVi } from "@/domain/formatters/format-date";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { ContentPendingSkeleton } from "@/routes/route-feedback";

import { chatKeys, loadMessages, markRead, reportMessage, setHeart, type ChatConversation, type ChatMessage } from "../api/chat-api";
import { usePresence } from "../realtime/presence-store";
import { patchQuery, refreshQuery } from "../realtime/refresh-query";
import { useChatConversation } from "../realtime/use-chat-conversation";
import { ChatAvatar, presenceLabel } from "./chat-avatar";
import { ChatComposer } from "./chat-composer";
import { counterpart, SUPPORT_STATUS } from "./chat-conversation-list";
import { ChatMessageBubble } from "./chat-message-bubble";

/** Marks the thread read up to `messageId` once it is actually on screen. */
function useMarkRead(portal: GraphQlPortal, conversationId: string, messageId: string | null) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!messageId) return;
    const mark = () => {
      if (document.visibilityState !== "visible") return;
      markRead(portal, conversationId, messageId).then(() => {
        refreshQuery(queryClient, ["chat", "conversations"]);
        refreshQuery(queryClient, chatKeys.unread);
      }, () => {}); // the next message or visit retries
    };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [portal, conversationId, messageId, queryClient]);
}

export function ChatThread({ conversation, me, role, portal, classLabel, onBack }: {
  conversation: ChatConversation;
  me: string;
  role: "STUDENT" | "TEACHER";
  portal: GraphQlPortal;
  classLabel?: string | null;
  onBack: () => void;
}) {
  const { id, readOnly } = conversation;
  const queryClient = useQueryClient();
  const other = counterpart(conversation, me);
  const presence = usePresence(other.userId);
  // shortcut: only the latest page; older history needs its own "load older" state (not this cache) when threads outgrow it.
  const query = useQuery({ queryKey: chatKeys.messages(id), queryFn: ({ signal }) => loadMessages(portal, id, {}, signal) });
  const messages = query.data ?? [];
  const { typingUserIds, sendTyping } = useChatConversation(id);
  const [reportId, setReportId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const scroller = useRef<HTMLDivElement>(null);

  const last = messages.at(-1);
  useMarkRead(portal, id, last && last.senderId !== me ? last.id : null);
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [last?.id, typingUserIds.length]);

  const heart = useMutation({
    mutationFn: ({ messageId, on }: { messageId: string; on: boolean }) => setHeart(portal, messageId, on),
    onSuccess: (updated) => {
      const queryKey = chatKeys.messages(id);
      patchQuery(queryClient, queryKey, () => queryClient.setQueryData<ChatMessage[]>(queryKey, (list) => list?.map((m) => (m.id === updated.id ? updated : m))));
    },
  });
  const report = useMutation({
    mutationFn: () => reportMessage(portal, reportId!, reason.trim()),
    onSuccess: () => { setReportId(null); setReason(""); toast.success("Đã gửi báo cáo."); },
  });

  const myLast = messages.map((m) => m.senderId).lastIndexOf(me);
  const readUpTo = conversation.participants.find((p) => p.userId === other.userId)?.lastReadMessageId;
  const seen = conversation.kind === "DIRECT" && myLast >= 0 && messages.findIndex((m) => m.id === readUpTo) >= myLast;
  const nameOf = (userId: string) => conversation.participants.find((p) => p.userId === userId)?.displayName ?? "";

  return (
    <Box component="section" aria-label="Hội thoại" sx={{ display: "flex", flexDirection: "column", minHeight: 0, minWidth: 0 }}>
      <Box sx={{ alignItems: "center", borderBottom: 1, borderColor: "divider", display: "flex", gap: 1.5, px: 2, py: 1.5 }}>
        <IconButton aria-label="Quay lại danh sách" onClick={onBack} sx={{ display: { md: "none" } }}><ArrowBackRoundedIcon /></IconButton>
        <ChatAvatar name={conversation.title} role={other.role} userId={other.userId} />
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h2" noWrap variant="h6">{conversation.title}</Typography>
          <Typography color="text.secondary" component="p" variant="caption">
            {conversation.kind === "SUPPORT" ? SUPPORT_STATUS[conversation.supportStatus ?? ""] : presenceLabel(presence)}
          </Typography>
        </Box>
      </Box>
      {role === "STUDENT" && conversation.kind === "DIRECT" && other.role === "STUDENT" ? (
        <Typography color="text.secondary" sx={{ px: 2, py: 0.75, textAlign: "center" }} variant="caption">
          {`Bạn cùng lớp${classLabel ? ` ${classLabel}` : ""}. Giáo viên chủ nhiệm có thể xem tin bị báo cáo.`}
        </Typography>
      ) : null}
      <Box ref={scroller} sx={{ display: "flex", flex: 1, flexDirection: "column", gap: 0.75, minHeight: 0, overflowY: "auto", px: 2, py: 1.5 }}>
        {query.isLoading ? <ContentPendingSkeleton /> : null}
        {query.isError ? <Typography color="error" role="alert" variant="body2">Không tải được tin nhắn.</Typography> : null}
        {messages.map((message, index) => (
          <Fragment key={message.id}>
            {index === 0 || formatDateVi(message.createdAt) !== formatDateVi(messages[index - 1].createdAt) ? (
              <Typography color="text.secondary" sx={{ alignSelf: "center", py: 0.5 }} variant="caption">{formatDateTimeVi(message.createdAt)}</Typography>
            ) : null}
            <ChatMessageBubble
              linkable={role === "STUDENT"} message={message} mine={message.senderId === me} readOnly={readOnly}
              onHeart={(on) => heart.mutate({ messageId: message.id, on })} onReport={() => setReportId(message.id)}
            />
            {seen && index === myLast ? <Typography color="text.secondary" sx={{ alignSelf: "flex-end" }} variant="caption">Đã xem</Typography> : null}
          </Fragment>
        ))}
        {typingUserIds.map((userId) => (
          <Typography color="text.secondary" key={userId} variant="caption">{`${nameOf(userId)} đang soạn…`}</Typography>
        ))}
      </Box>
      <ChatComposer conversationId={id} key={id} onTyping={sendTyping} portal={portal} readOnly={readOnly} />
      <ErgConfirmDialog
        confirmDisabled={!reason.trim()} confirmLabel="Gửi báo cáo" loading={report.isPending} open={reportId !== null} title="Báo cáo tin nhắn"
        onCancel={() => { setReportId(null); setReason(""); }} onConfirm={() => report.mutate()}
      >
        <TextField autoFocus fullWidth label="Lý do" margin="dense" multiline onChange={(event) => setReason(event.target.value)} slotProps={{ htmlInput: { maxLength: 500 } }} value={reason} />
      </ErgConfirmDialog>
    </Box>
  );
}
