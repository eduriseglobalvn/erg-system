import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import SentimentSatisfiedAltRoundedIcon from "@mui/icons-material/SentimentSatisfiedAltRounded";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import Popover from "@mui/material/Popover";
import Typography from "@mui/material/Typography";

import { formatDateVi, formatTimeVi } from "@/domain/formatters/format-date";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { QUIZ_IMAGE_TYPES } from "@/lib/media/quiz-image";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { chatKeys, sendMessage, type ChatConversation, type ChatMessage } from "../api/chat-api";
import { patchQuery, refreshQuery, refreshSoon } from "../realtime/refresh-query";
import { ChatDraftChips } from "./chat-draft-chips";
import { MAX_BODY, useChatDraft } from "./use-chat-draft";

const EMOJI = ["😀", "😂", "🥰", "😎", "🤔", "😢", "😡", "😴", "👍", "👏", "🙏", "💪", "❤️", "🔥", "🎉", "✅", "⭐", "📚", "✏️", "💯"];

/** Remount it per conversation (`key`) so a draft never follows the user into another thread. */
export function ChatComposer({ conversationId, portal, readOnly, peerLocked, memberLock, onSent, onTyping }: {
  conversationId: string;
  portal: GraphQlPortal;
  readOnly: boolean;
  /** Read-only because a teacher or admin locked chat between students. */
  peerLocked?: boolean;
  /** Read-only because of the student's own lock. */
  memberLock?: ChatConversation["memberLock"];
  onSent?: (message: ChatMessage) => void;
  onTyping?: () => void;
}) {
  const queryClient = useQueryClient();
  const input = useRef<HTMLTextAreaElement>(null);
  const draft = useChatDraft(
    portal,
    (payload) => sendMessage(portal, { conversationId, ...payload }).catch((error: unknown) => {
      // The class may have been locked meanwhile: the fresh conversation closes this box and says why.
      refreshQuery(queryClient, ["chat", "conversations"]);
      throw error;
    }),
    (message) => {
      const queryKey = chatKeys.messages(conversationId);
      patchQuery(queryClient, queryKey, () => queryClient.setQueryData<ChatMessage[]>(queryKey, (list) =>
        list && (list.some((m) => m.id === message.id) ? list : [...list, message])));
      refreshSoon(queryClient, ["chat", "conversations"]);
      onSent?.(message);
    },
  );
  const until = memberLock?.until;
  useEffect(() => {
    if (!until) return;
    // The lock ends by itself and nothing is pushed then: ask once more, a little after.
    const timer = setTimeout(() => refreshQuery(queryClient, ["chat", "conversations"]), Math.max(0, new Date(until).getTime() - Date.now()) + 2_000);
    return () => clearTimeout(timer);
  }, [queryClient, until]);

  const { body, images } = draft;
  const [emojiAnchor, setEmojiAnchor] = useState<HTMLElement | null>(null);

  const blocked = readOnly || draft.pending || draft.tooLong || (!body && images.length === 0);
  const submit = () => {
    if (blocked) return;
    // Focused inside the tap itself, so the iPhone keyboard stays open.
    input.current?.focus();
    draft.submit();
  };

  if (readOnly && memberLock) {
    return (
      <Box role="status" sx={{ bgcolor: t.statusTint.warning.bg, color: t.statusTint.warning.color, px: 2, py: 1.5 }}>
        <Typography component="p" variant="subtitle2">{until ? `Em bị khoá chat đến ${formatTimeVi(until)} ngày ${formatDateVi(until)}` : "Em bị khoá chat đến khi được mở lại"}</Typography>
        <Typography component="p" sx={{ overflowWrap: "anywhere" }} variant="body2">
          {memberLock.note ? `Lời nhắn: ${memberLock.note}` : "Tin em gửi đã vi phạm quy định chat."}
        </Typography>
        <Typography component="p" variant="body2">Em vẫn nhắn riêng được cho giáo viên và IT.</Typography>
      </Box>
    );
  }
  return (
    <Box component="form" onSubmit={(event) => { event.preventDefault(); submit(); }} sx={{ px: 1.5, py: 1.25 }}>
      {readOnly ? <Typography color="text.secondary" sx={{ pb: 1 }} variant="body2">{peerLocked ? "Nhắn tin giữa học sinh đang được khoá. Em vẫn nhắn được cho giáo viên và IT." : "Bạn không còn nhắn được trong cuộc trò chuyện này."}</Typography> : null}
      {draft.errorText ? <Typography color="error" role="alert" sx={{ pb: 1 }} variant="body2">{draft.errorText}</Typography> : null}
      {images.length ? (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, pb: 1 }}>
          <ChatDraftChips disabled={draft.pending} images={images} onRemove={draft.removeImage} />
        </Box>
      ) : null}
      <Box sx={{ alignItems: "flex-end", display: "flex", gap: 0.75 }}>
        <IconButton aria-label="Gửi ảnh" component="label" sx={{ color: "primary.main" }} disabled={readOnly || draft.pending || draft.imagesFull}>
          <ImageOutlinedIcon />
          <input
            accept={QUIZ_IMAGE_TYPES.join(",")}
            hidden
            multiple
            onChange={draft.pickImages}
            type="file"
          />
        </IconButton>
        <InputBase
          disabled={readOnly}
          fullWidth
          inputProps={{ "aria-label": "Nội dung tin nhắn" }}
          inputRef={input}
          maxRows={4}
          multiline
          onChange={(event) => { draft.setText(event.target.value); onTyping?.(); }}
          onKeyDown={(event) => {
            // Enter that only confirms a Vietnamese IME candidate must not send (Safari reports it as keyCode 229).
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
            event.preventDefault();
            submit();
          }}
          placeholder="Aa"
          // Not `disabled` while sending: that would drop focus.
          readOnly={draft.pending}
          sx={{ bgcolor: t.color.surfaceMuted, borderRadius: `${t.radius.shell}px`, minHeight: 40, px: 2 }}
          value={draft.text}
        />
        <IconButton aria-label="Chèn biểu tượng cảm xúc" sx={{ color: "primary.main" }} disabled={readOnly} onClick={(event) => setEmojiAnchor(event.currentTarget)}><SentimentSatisfiedAltRoundedIcon /></IconButton>
        <Popover
          anchorEl={emojiAnchor} anchorOrigin={{ horizontal: "right", vertical: "top" }} onClose={() => setEmojiAnchor(null)} open={Boolean(emojiAnchor)}
          transformOrigin={{ horizontal: "right", vertical: "bottom" }}
        >
          <Box sx={{ display: "grid", gap: 0.25, gridTemplateColumns: "repeat(5, 1fr)", p: 1 }}>
            {EMOJI.map((emoji) => (
              <IconButton aria-label={`Chèn ${emoji}`} key={emoji} onClick={() => { draft.setText(draft.text + emoji); onTyping?.(); }} sx={{ color: "text.primary", typography: "h6" }}>{emoji}</IconButton>
            ))}
          </Box>
        </Popover>
        <IconButton aria-label="Gửi" color="primary" disabled={blocked} type="submit"><SendRoundedIcon /></IconButton>
      </Box>
      {body ? <Typography color={draft.tooLong ? "error" : "text.secondary"} component="p" sx={{ textAlign: "right" }} variant="caption">{`${body.length}/${MAX_BODY}`}</Typography> : null}
    </Box>
  );
}
