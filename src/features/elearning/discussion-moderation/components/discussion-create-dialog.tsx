import { useState } from "react";
import Button from "@mui/material/Button";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";

/** "Tạo câu hỏi": a teacher opens a question thread for the students of the class. Resolves when saved. */
export function DiscussionCreateDialog({ className, onClose, onSubmit, open }: {
  className: string;
  onClose: () => void;
  onSubmit: (title: string, content: string) => Promise<unknown>;
  open: boolean;
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const canSubmit = title.trim().length > 0 && content.trim().length > 0 && !sending;

  async function submit() {
    if (!canSubmit) return;
    setSending(true);
    try {
      await onSubmit(title.trim(), content.trim());
      setTitle("");
      setContent("");
      onClose();
    } catch {
      // The global mutation toast reported it; keep the text so the teacher can retry.
    } finally {
      setSending(false);
    }
  }

  return (
    <ErgDialog
      open={open}
      title="Tạo câu hỏi"
      description={`Học viên lớp ${className} sẽ thấy và trả lời câu hỏi này.`}
      onClose={sending ? undefined : onClose}
      actions={(
        <>
          <Button disabled={sending} variant="text" onClick={onClose}>Huỷ</Button>
          <ErgButton disabled={!canSubmit} loading={sending} onClick={() => void submit()}>Đăng câu hỏi</ErgButton>
        </>
      )}
    >
      <ErgTextField autoFocus label="Tiêu đề" onChange={(event) => setTitle(event.target.value)} slotProps={{ htmlInput: { maxLength: 200 } }} sx={{ mt: 1 }} value={title} />
      <ErgTextField label="Nội dung" maxRows={10} minRows={4} multiline onChange={(event) => setContent(event.target.value)} slotProps={{ htmlInput: { maxLength: 4000 } }} sx={{ mt: 2 }} value={content} />
    </ErgDialog>
  );
}
