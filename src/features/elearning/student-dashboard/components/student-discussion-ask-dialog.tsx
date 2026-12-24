import { useState } from "react";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { MentionField } from "@/features/elearning/student-dashboard/components/discussion-mention";
import { mentionedIds, type MentionPerson } from "@/features/elearning/student-dashboard/utils/discussion-mention";

/** "Đặt câu hỏi": a question plus an optional subject picked from the subjects already in the class feed. */
export function AskQuestionDialog({ onClose, onSubmit, open, people, subjects }: {
  onClose: () => void;
  onSubmit: (content: string, subject: string | undefined, mentionUserIds: string[]) => void;
  open: boolean;
  people: readonly MentionPerson[];
  subjects: string[];
}) {
  const [content, setContent] = useState("");
  const [subject, setSubject] = useState("");
  const canSubmit = content.trim().length > 0;

  function submit() {
    if (!canSubmit) return;
    onSubmit(content.trim(), subject || undefined, mentionedIds(content, people));
    setContent("");
    setSubject("");
  }

  return (
    <ErgDialog
      open={open}
      title="Đặt câu hỏi"
      description="Viết rõ câu hỏi và phần bạn chưa hiểu. Gõ @ để nhắc bạn cùng lớp hoặc thầy cô. Giáo viên xem và duyệt mọi bài viết."
      onClose={onClose}
      actions={(
        <>
          <Button variant="text" onClick={onClose}>Hủy</Button>
          <Button disabled={!canSubmit} variant="contained" onClick={submit}>Đăng câu hỏi</Button>
        </>
      )}
    >
      <MentionField autoFocus fullWidth multiline minRows={3} maxRows={8} label="Câu hỏi" people={people} value={content} onChange={setContent} sx={{ mt: 1 }} />
      {subjects.length ? (
        <TextField select fullWidth label="Môn học" value={subject} onChange={(event) => setSubject(event.target.value)} sx={{ mt: 2 }}>
          <MenuItem value="">Không chọn môn</MenuItem>
          {subjects.map((name) => <MenuItem key={name} value={name}>{name}</MenuItem>)}
        </TextField>
      ) : null}
    </ErgDialog>
  );
}
