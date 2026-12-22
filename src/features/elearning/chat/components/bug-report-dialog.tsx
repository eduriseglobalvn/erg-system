import { useQueryClient } from "@tanstack/react-query";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { MobileBottomSheet } from "@/features/lms/mobile/components/mobile-bottom-sheet";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { QUIZ_IMAGE_TYPES } from "@/lib/media/quiz-image";

import { chatKeys, createSupport, studentChatPortal, type ChatConversation } from "../api/chat-api";
import { refreshQuery } from "../realtime/refresh-query";
import { ChatDraftChips } from "./chat-draft-chips";
import { MAX_BODY, MAX_IMAGES, useChatDraft } from "./use-chat-draft";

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
  const context = deviceContext();
  const draft = useChatDraft(
    portal,
    (payload) => createSupport(portal, { ...payload, context: deviceContext() }),
    (conversation) => {
      // Listed right away, so the thread opens without waiting for the refetch.
      queryClient.setQueryData<ChatConversation[]>(chatKeys.conversations(), (list) =>
        list && [conversation, ...list.filter((c) => c.id !== conversation.id)]);
      refreshQuery(queryClient, ["chat", "conversations"]);
      onOpened(conversation.id);
      onClose();
    },
  );
  const { body, images } = draft;
  const blocked = draft.pending || !body || draft.tooLong;
  // Phone students reach chat through Hộp thư; everyone else through Tin nhắn.
  const reply = `IT trả lời trong ${mobile && portal === studentChatPortal() ? "Hộp thư" : "Tin nhắn"} › Hỗ trợ IT.`;

  const form = (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "minmax(0, 1fr)", pt: 1 }}>
      <TextField
        disabled={draft.pending} error={draft.tooLong} fullWidth helperText={`${body.length}/${MAX_BODY}`} label="Nội dung"
        minRows={4} multiline onChange={(event) => draft.setText(event.target.value)} value={draft.text}
      />
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
        <ChatDraftChips disabled={draft.pending} images={images} onRemove={draft.removeImage} />
        <Button component="label" disabled={draft.pending || draft.imagesFull} size="small" startIcon={<ImageOutlinedIcon />} variant="outlined">
          Thêm ảnh
          <input
            accept={QUIZ_IMAGE_TYPES.join(",")}
            disabled={draft.pending || draft.imagesFull}
            hidden
            multiple
            onChange={draft.pickImages}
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
      {draft.errorText ? <Typography color="error" role="alert" variant="body2">{draft.errorText}</Typography> : null}
    </Box>
  );
  const actions = (
    <>
      <Button disabled={draft.pending} onClick={onClose} variant="text">Huỷ</Button>
      <Button disabled={blocked} onClick={draft.submit} variant="contained">{mobile ? "Gửi cho IT" : "Gửi"}</Button>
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
