import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import CancelRoundedIcon from "@mui/icons-material/CancelRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Radio from "@mui/material/Radio";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgErrorState } from "@/components/erg-mui/erg-feedback";
import { ContentPendingSkeleton } from "@/routes/route-feedback";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { chatKeys, loadBannedWords, updateBannedWords } from "../api/chat-api";
import { ChatChoice } from "./chat-choice";

const MODES = [
  { mode: "BLOCK", label: "Không cho gửi", text: "Hiện «Tin có từ không phù hợp, em sửa lại nhé.»" },
  { mode: "MASK", label: "Vẫn gửi, từ bị che ***", text: "Cả lớp thấy tin đã che từ." },
];
const cardSx = { bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, p: 2 };

/** Admin: the words a student may not send, and what happens when they try. */
export function ChatBannedWords() {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<string | null>(null);
  const query = useQuery({ meta: { silent: true }, queryKey: chatKeys.bannedWords, queryFn: ({ signal }) => loadBannedWords("lcms", signal) });
  const change = useMutation({
    meta: { silent: true },
    mutationFn: (input: { add?: string[]; remove?: string; mode?: string }) => updateBannedWords("lcms", input),
    onSuccess: (updated, input) => {
      queryClient.setQueryData(chatKeys.bannedWords, updated);
      if (input.add) setDraft(null);
      toast.success(input.add ? "Đã thêm từ cấm." : input.remove ? `Đã bỏ «${input.remove}».` : "Đã lưu.");
    },
    onError: () => { toast.error("Chưa lưu được. Vui lòng thử lại."); },
  });
  if (query.isLoading) return <ContentPendingSkeleton />;
  if (!query.data) return <ErgErrorState action={<Button onClick={() => void query.refetch()} variant="outlined">Thử lại</Button>} description="Kiểm tra mạng rồi thử lại." title="Không tải được danh sách từ cấm" />;
  const { words, mode } = query.data;
  const added = (draft ?? "").split(/[,\n]/).map((word) => word.trim()).filter(Boolean);
  return (
    <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 2fr) minmax(0, 1fr)" } }}>
      <Box sx={cardSx}>
        <Box sx={{ alignItems: "center", display: "flex", gap: 2, justifyContent: "space-between", mb: 2 }}>
          <Typography component="h2" variant="subtitle1">{`Danh sách từ cấm · ${words.length} từ`}</Typography>
          <Button onClick={() => setDraft("")} variant="contained">Thêm từ</Button>
        </Box>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          {words.map((word) => <Chip disabled={change.isPending} key={word} label={word} deleteIcon={<CancelRoundedIcon titleAccess={`Bỏ từ ${word}`} />} onDelete={() => change.mutate({ remove: word })} variant="outlined" />)}
          {words.length ? null : <Typography color="text.secondary" variant="body2">Chưa có từ nào.</Typography>}
        </Box>
        <Typography color="text.secondary" component="p" sx={{ mt: 2 }} variant="body2">
          Nhận cả chữ viết hoa, kéo dài và chèn dấu chấm giữa chữ. Cụm từ hai tiếng trở lên nhận cả khi viết không dấu. Từ một tiếng viết không dấu dễ trùng từ bình thường, muốn chặn thì thêm riêng. Chỉ áp dụng cho tin học sinh gửi, trừ tin gửi IT.
        </Typography>
      </Box>
      <Box sx={cardSx}>
        <Typography component="h2" sx={{ mb: 1.5 }} variant="subtitle1">Khi học sinh gõ từ cấm</Typography>
        <Box aria-label="Khi học sinh gõ từ cấm" role="radiogroup" sx={{ display: "grid", gap: 1 }}>
          {MODES.map((choice) => (
            <ChatChoice
              control={<Radio checked={mode === choice.mode} disabled={change.isPending} name="chat-word-mode" onChange={() => change.mutate({ mode: choice.mode })} size="small" value={choice.mode} />}
              key={choice.mode} label={choice.label} on={mode === choice.mode} suggested={choice.mode === "BLOCK"} text={choice.text}
            />
          ))}
        </Box>
      </Box>
      <ErgConfirmDialog
        confirmDisabled={!added.length} confirmLabel="Thêm" loading={change.isPending} onCancel={() => setDraft(null)} onConfirm={() => change.mutate({ add: added })} open={draft !== null} title="Thêm từ cấm"
      >
        <TextField autoFocus fullWidth helperText="Nhiều từ thì cách nhau bằng dấu phẩy." label="Từ hoặc cụm từ" margin="dense" onChange={(event) => setDraft(event.target.value)} value={draft ?? ""} />
      </ErgConfirmDialog>
    </Box>
  );
}
