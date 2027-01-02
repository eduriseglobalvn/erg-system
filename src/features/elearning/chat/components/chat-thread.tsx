import { Fragment, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import InfoRoundedIcon from "@mui/icons-material/InfoRounded";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { formatDateTimeVi, formatDateVi } from "@/domain/formatters/format-date";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { ContentPendingSkeleton } from "@/routes/route-feedback";

import { chatKeys, loadMessages, reactToMessage, reportMessage, type ChatConversation, type ChatMessage } from "../api/chat-api";
import { usePresence } from "../realtime/presence-store";
import { patchQuery, refreshQuery } from "../realtime/refresh-query";
import { useChatConversation } from "../realtime/use-chat-conversation";
import { useMarkRead } from "../realtime/use-mark-read";
import { ChatAvatar, presenceLabel } from "./chat-avatar";
import { ChatComposer } from "./chat-composer";
import { counterpart, isGroupChat, SUPPORT_STATUS } from "./chat-conversation-list";
import { BUBBLE_AVATAR, ChatMessageBubble } from "./chat-message-bubble";
import { withMyReaction } from "./chat-reactions";
import { chatSoftGradient } from "./chat-styles";
import { useScrollToNewest } from "./use-scroll-to-newest";

export function ChatThread({ conversation, me, role, portal, classLabel, onBack, onToggleInfo }: {
  conversation: ChatConversation;
  me: string;
  role: "STUDENT" | "TEACHER";
  portal: GraphQlPortal;
  classLabel?: string | null;
  onBack: () => void;
  /** Shows or hides the side panel; narrower screens only offer it for groups (their member list). */
  onToggleInfo?: () => void;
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

  const last = messages[messages.length - 1];
  useMarkRead(portal, id, last && last.senderId !== me ? last.id : null);
  const scroller = useScrollToNewest(last?.id, typingUserIds.length);

  const messagesKey = chatKeys.messages(id);
  const patchMessage = (messageId: string, change: (message: ChatMessage) => ChatMessage) =>
    queryClient.setQueryData<ChatMessage[]>(messagesKey, (list) => list?.map((m) => (m.id === messageId ? change(m) : m)));
  const react = useMutation({
    mutationFn: ({ messageId, emoji }: { messageId: string; emoji: string }) => reactToMessage(portal, messageId, emoji),
    // Shown at once; the server's answer (or a refetch when it refuses) settles it.
    onMutate: ({ messageId, emoji }) => { patchMessage(messageId, (m) => withMyReaction(m, emoji)); },
    onSuccess: (updated) => patchQuery(queryClient, messagesKey, () => patchMessage(updated.id, () => updated)),
    onError: () => { toast.error("Không thả được cảm xúc."); refreshQuery(queryClient, messagesKey); },
  });
  const report = useMutation({
    mutationFn: () => reportMessage(portal, reportId!, reason.trim()),
    onSuccess: () => { setReportId(null); setReason(""); toast.success("Đã gửi báo cáo."); },
  });

  const myLast = messages.map((m) => m.senderId).lastIndexOf(me);
  const readUpTo = conversation.participants.find((p) => p.userId === other.userId)?.lastReadMessageId;
  const seen = conversation.kind === "DIRECT" && myLast >= 0 && messages.findIndex((m) => m.id === readUpTo) >= myLast;
  const nameOf = (userId: string) => conversation.participants.find((p) => p.userId === userId)?.displayName ?? "";
  const roleOf = (userId: string) => conversation.participants.find((p) => p.userId === userId)?.role;
  const newDay = (index: number) => index === 0 || formatDateVi(messages[index].createdAt) !== formatDateVi(messages[index - 1].createdAt);
  const group = isGroupChat(conversation);
  const subtitle = conversation.kind === "SUPPORT" ? SUPPORT_STATUS[conversation.supportStatus ?? ""] : group ? `${conversation.participants.length} thành viên` : presenceLabel(presence);

  return (
    <Box component="section" aria-label="Hội thoại" sx={{ display: "flex", flexDirection: "column", minHeight: 0, minWidth: 0 }}>
      <Box sx={{ alignItems: "center", borderBottom: 1, borderColor: "divider", display: "flex", gap: 1.5, px: 2, py: 1.25 }}>
        <IconButton aria-label="Quay lại danh sách" onClick={onBack} sx={{ display: { md: "none" } }}><ArrowBackRoundedIcon /></IconButton>
        <ChatAvatar name={conversation.title} role={other.role} userId={other.userId} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="h2" noWrap variant="subtitle1">{conversation.title}</Typography>
          <Typography color="text.secondary" component="p" variant="caption">{subtitle}</Typography>
        </Box>
        {onToggleInfo ? <IconButton aria-label="Thông tin đoạn chat" color="primary" onClick={onToggleInfo} sx={{ display: group ? "inline-flex" : { xs: "none", lg: "inline-flex" } }}><InfoRoundedIcon /></IconButton> : null}
      </Box>
      {role === "STUDENT" && group ? (
        <Typography color="text.secondary" sx={{ px: 2, py: 0.75, textAlign: "center" }} variant="caption">Giáo viên chủ nhiệm có thể xem tin bị báo cáo trong nhóm.</Typography>
      ) : null}
      {role === "STUDENT" && conversation.kind === "DIRECT" && other.role === "STUDENT" ? (
        <Typography color="text.secondary" sx={{ px: 2, py: 0.75, textAlign: "center" }} variant="caption">
          {`Bạn cùng lớp${classLabel ? ` ${classLabel}` : ""}. Giáo viên chủ nhiệm có thể xem tin bị báo cáo.`}
        </Typography>
      ) : null}
      <Box ref={scroller} sx={{ display: "flex", flex: 1, flexDirection: "column", minHeight: 0, overflowY: "auto", px: 2, py: 1.5 }}>
        {query.isLoading ? <ContentPendingSkeleton /> : null}
        {query.isSuccess ? (
          <Box aria-hidden sx={{ alignItems: "center", background: chatSoftGradient, display: "flex", flexDirection: "column", gap: 0.5, mt: -1.5, mx: -2, pb: 2.5, pt: 4 }}>
            <ChatAvatar name={conversation.title} role={other.role} size={72} userId={other.userId} />
            <Typography variant="subtitle1">{conversation.title}</Typography>
            <Typography color="text.secondary" variant="caption">{conversation.kind === "SUPPORT" ? "Bộ phận IT của ERG" : subtitle}</Typography>
          </Box>
        ) : null}
        {query.isError ? <Typography color="error" role="alert" variant="body2">Không tải được tin nhắn.</Typography> : null}
        {messages.map((message, index) => (
          <Fragment key={message.id}>
            {newDay(index) ? (
              <Typography color="text.secondary" sx={{ alignSelf: "center", bgcolor: "action.hover", borderRadius: 999, mb: 0.5, mt: 1.5, px: 1.25, py: 0.25 }} variant="caption">{formatDateTimeVi(message.createdAt)}</Typography>
            ) : null}
            <ChatMessageBubble
              avatar={<ChatAvatar name={nameOf(message.senderId) || conversation.title} role={roleOf(message.senderId) ?? other.role} size={BUBBLE_AVATAR} userId={message.senderId} />}
              first={newDay(index) || messages[index - 1].senderId !== message.senderId}
              last={index === messages.length - 1 || newDay(index + 1) || messages[index + 1].senderId !== message.senderId}
              linkable={role === "STUDENT"} message={message} mine={message.senderId === me} readOnly={readOnly}
              onReact={(emoji) => react.mutate({ messageId: message.id, emoji })} onReport={() => setReportId(message.id)} senderName={group ? nameOf(message.senderId) : undefined}
            />
            {seen && index === myLast ? <Typography color="text.secondary" sx={{ alignSelf: "flex-end" }} variant="caption">Đã xem</Typography> : null}
          </Fragment>
        ))}
        {typingUserIds.map((userId) => (
          <Typography color="text.secondary" key={userId} sx={{ alignSelf: "flex-start", bgcolor: "action.hover", borderRadius: 999, ml: `${BUBBLE_AVATAR + 6}px`, mt: 1, px: 1.5, py: 0.75 }} variant="caption">{`${nameOf(userId)} đang soạn…`}</Typography>
        ))}
      </Box>
      <ChatComposer conversationId={id} key={id} memberLock={conversation.memberLock} onTyping={sendTyping} peerLocked={conversation.peerLocked} portal={portal} readOnly={readOnly} />
      <ErgConfirmDialog
        confirmDisabled={!reason.trim()} confirmLabel="Gửi báo cáo" loading={report.isPending} open={reportId !== null} title="Báo cáo tin nhắn"
        onCancel={() => { setReportId(null); setReason(""); }} onConfirm={() => report.mutate()}
      >
        <TextField autoFocus fullWidth label="Lý do" margin="dense" multiline onChange={(event) => setReason(event.target.value)} slotProps={{ htmlInput: { maxLength: 500 } }} value={reason} />
      </ErgConfirmDialog>
    </Box>
  );
}
