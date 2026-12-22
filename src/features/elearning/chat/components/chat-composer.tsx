import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import Typography from "@mui/material/Typography";

import type { GraphQlPortal } from "@/lib/graphql-client";
import { QUIZ_IMAGE_TYPES, QuizImageRejectedError } from "@/lib/media/quiz-image";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { chatKeys, sendMessage, type ChatMessage } from "../api/chat-api";
import { uploadChatImage } from "../api/chat-media";
import { patchQuery, refreshQuery } from "../realtime/refresh-query";

const MAX_BODY = 4000;
const MAX_IMAGES = 3;

/** Remount it per conversation (`key`) so a draft never follows the user into another thread. */
export function ChatComposer({ conversationId, portal, readOnly, onSent, onTyping }: {
  conversationId: string;
  portal: GraphQlPortal;
  readOnly: boolean;
  onSent?: (message: ChatMessage) => void;
  onTyping?: () => void;
}) {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [images, setImages] = useState<File[]>([]);
  // Kept while the same draft is retried, so a send whose response was lost is not stored twice.
  const key = useRef<string | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const body = text.trim();

  const send = useMutation({
    meta: { silent: true },
    mutationFn: async () => {
      key.current ??= crypto.randomUUID();
      const idempotencyKey = key.current;
      const attachmentIds = await Promise.all(images.map((file) => uploadChatImage(portal, file)));
      return sendMessage(portal, { conversationId, body, attachmentIds, idempotencyKey });
    },
    onSuccess: (message) => {
      key.current = null;
      setText("");
      setImages([]);
      const queryKey = chatKeys.messages(conversationId);
      patchQuery(queryClient, queryKey, () => queryClient.setQueryData<ChatMessage[]>(queryKey, (list) =>
        list && (list.some((m) => m.id === message.id) ? list : [...list, message])));
      refreshQuery(queryClient, ["chat", "conversations"]);
      onSent?.(message);
    },
  });

  const blocked = readOnly || send.isPending || body.length > MAX_BODY || (!body && images.length === 0);
  const submit = () => {
    if (blocked) return;
    // Focused inside the tap itself, so the iPhone keyboard stays open.
    input.current?.focus();
    send.mutate();
  };
  const edit = (change: () => void) => {
    key.current = null; // a different message
    send.reset();
    change();
  };

  return (
    <Box component="form" onSubmit={(event) => { event.preventDefault(); submit(); }} sx={{ borderTop: 1, borderColor: "divider", px: 1.5, py: 1.25 }}>
      {readOnly ? <Typography color="text.secondary" sx={{ pb: 1 }} variant="body2">Bạn không còn nhắn được trong cuộc trò chuyện này.</Typography> : null}
      {send.isError ? (
        <Typography color="error" role="alert" sx={{ pb: 1 }} variant="body2">
          {send.error instanceof QuizImageRejectedError ? send.error.message : "Chưa gửi được. Bấm gửi để thử lại."}
        </Typography>
      ) : null}
      {images.length ? (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, pb: 1 }}>
          {images.map((file, index) => (
            <Chip disabled={send.isPending} key={`${file.name}-${index}`} label={file.name} onDelete={() => edit(() => setImages(images.filter((_, i) => i !== index)))} />
          ))}
        </Box>
      ) : null}
      <Box sx={{ alignItems: "flex-end", display: "flex", gap: 0.75 }}>
        <IconButton aria-label="Gửi ảnh" component="label" disabled={readOnly || send.isPending || images.length >= MAX_IMAGES}>
          <ImageOutlinedIcon />
          <input
            accept={QUIZ_IMAGE_TYPES.join(",")}
            hidden
            multiple
            onChange={(event) => {
              const picked = Array.from(event.target.files ?? []);
              event.target.value = "";
              edit(() => setImages([...images, ...picked].slice(0, MAX_IMAGES)));
            }}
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
          onChange={(event) => { edit(() => setText(event.target.value)); onTyping?.(); }}
          onKeyDown={(event) => {
            // isComposing: Enter that only confirms a Vietnamese IME candidate must not send.
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            submit();
          }}
          placeholder="Aa"
          // Not `disabled` while sending: that would drop focus.
          readOnly={send.isPending}
          sx={{ bgcolor: t.color.surfaceMuted, borderRadius: `${t.radius.card}px`, minHeight: 40, px: 2 }}
          value={text}
        />
        <IconButton aria-label="Gửi" color="primary" disabled={blocked} type="submit"><SendRoundedIcon /></IconButton>
      </Box>
      {body ? <Typography color={body.length > MAX_BODY ? "error" : "text.secondary"} component="p" sx={{ textAlign: "right" }} variant="caption">{`${body.length}/${MAX_BODY}`}</Typography> : null}
    </Box>
  );
}
