import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { MobileBottomSheet } from "@/features/lms/mobile/components/mobile-bottom-sheet";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { QUIZ_IMAGE_TYPES, QuizImageRejectedError } from "@/lib/media/quiz-image";

import { chatKeys, createSupport, type ChatConversation } from "../api/chat-api";
import { uploadChatImage } from "../api/chat-media";
import { refreshQuery } from "../realtime/refresh-query";

const MAX_BODY = 4000;
const MAX_IMAGES = 3;
const TITLE = "Báo lỗi cho IT";

const deviceContext = () => ({
  userAgent: navigator.userAgent,
  screen: `${window.innerWidth}x${window.innerHeight}`,
  appVersion: import.meta.env.VITE_APP_VERSION ?? "",
  path: window.location.pathname,
});

/** Opens a SUPPORT conversation. Stays mounted while closed, so an unsent draft survives closing. */
export function BugReportDialog({ open, mobile, portal, onClose, onOpened }: {
  open: boolean;
  mobile: boolean;
  portal: GraphQlPortal;
  onClose: () => void;
  onOpened: (conversationId: string) => void;
}) {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [images, setImages] = useState<File[]>([]);
  // Kept while the same draft is retried, so a send whose response was lost does not open two tickets.
  const key = useRef<string | null>(null);
  const body = text.trim();
  const context = deviceContext();

  const send = useMutation({
    meta: { silent: true },
    mutationFn: async () => {
      key.current ??= crypto.randomUUID();
      const idempotencyKey = key.current;
      const attachmentIds = await Promise.all(images.map((file) => uploadChatImage(portal, file)));
      return createSupport(portal, { body, attachmentIds, context: deviceContext(), idempotencyKey });
    },
    onSuccess: (conversation) => {
      key.current = null;
      setText("");
      setImages([]);
      // Listed right away, so the thread opens without waiting for the refetch.
      queryClient.setQueryData<ChatConversation[]>(chatKeys.conversations(), (list) =>
        list && [conversation, ...list.filter((c) => c.id !== conversation.id)]);
      refreshQuery(queryClient, ["chat", "conversations"]);
      onOpened(conversation.id);
      onClose();
    },
  });

  const edit = (change: () => void) => {
    key.current = null; // a different report
    send.reset();
    change();
  };
  const blocked = send.isPending || !body || body.length > MAX_BODY;
  // Phone students reach chat through Hộp thư; everyone else through Tin nhắn.
  const reply = `IT trả lời trong ${mobile && portal === "elearning" ? "Hộp thư" : "Tin nhắn"} › Hỗ trợ IT.`;

  const form = (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "minmax(0, 1fr)", pt: 1 }}>
      <TextField
        disabled={send.isPending} error={body.length > MAX_BODY} fullWidth helperText={`${body.length}/${MAX_BODY}`} label="Nội dung"
        minRows={4} multiline onChange={(event) => edit(() => setText(event.target.value))} value={text}
      />
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
        {images.map((file, index) => (
          <Chip disabled={send.isPending} key={`${file.name}-${index}`} label={file.name} onDelete={() => edit(() => setImages(images.filter((_, i) => i !== index)))} />
        ))}
        <Button component="label" disabled={send.isPending || images.length >= MAX_IMAGES} size="small" startIcon={<ImageOutlinedIcon />} variant="outlined">
          Thêm ảnh
          <input
            accept={QUIZ_IMAGE_TYPES.join(",")}
            disabled={send.isPending || images.length >= MAX_IMAGES}
            hidden
            multiple
            onChange={(event) => {
              const picked = Array.from(event.target.files ?? []);
              event.target.value = "";
              edit(() => setImages([...images, ...picked].slice(0, MAX_IMAGES)));
            }}
            type="file"
          />
        </Button>
        <Typography color="text.secondary" variant="caption">{`${images.length}/${MAX_IMAGES} ảnh · tối đa 5 MB/ảnh`}</Typography>
      </Box>
      <Box component="details">
        <Typography component="summary" sx={{ cursor: "pointer" }} variant="body2">Thông tin máy sẽ gửi kèm</Typography>
        <Box sx={{ color: "text.secondary", overflowWrap: "anywhere", pt: 0.5 }}>
          {[`Trang: ${context.path}`, `Màn hình: ${context.screen}`, `Trình duyệt: ${context.userAgent}`, `Bản app: ${context.appVersion || "không rõ"}`, "Không gửi mật khẩu hay bài làm."].map((line) => (
            <Typography component="p" key={line} variant="caption">{line}</Typography>
          ))}
        </Box>
      </Box>
      {send.isError ? (
        <Typography color="error" role="alert" variant="body2">
          {send.error instanceof QuizImageRejectedError ? send.error.message : "Chưa gửi được. Bấm gửi để thử lại."}
        </Typography>
      ) : null}
    </Box>
  );
  const actions = (
    <>
      <Button onClick={onClose} variant="text">Huỷ</Button>
      <Button disabled={blocked} onClick={() => send.mutate()} variant="contained">{mobile ? "Gửi cho IT" : "Gửi"}</Button>
    </>
  );

  return mobile ? (
    <MobileBottomSheet description={reply} onOpenChange={(next) => { if (!next) onClose(); }} open={open} title={TITLE}>
      {form}
      <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: "1fr 2fr", pt: 2 }}>{actions}</Box>
    </MobileBottomSheet>
  ) : (
    <ErgDialog actions={actions} description={reply} onClose={onClose} open={open} title={TITLE}>{form}</ErgDialog>
  );
}
