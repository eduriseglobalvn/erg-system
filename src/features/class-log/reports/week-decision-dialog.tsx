import { useState } from "react";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgTextField } from "@/components/erg-mui/erg-form";

import type { ClassLogWeekKey } from "../api/class-log-api";
import { useDecideWeek, type WeekDecision } from "./lesson-review-query";

const texts: Record<WeekDecision, { title: string; confirm: string; description: string }> = {
  approve: { title: "Xác nhận sổ đầu bài", confirm: "Xác nhận sổ", description: "Sau khi xác nhận, sổ tuần này bị khoá: giáo viên không sửa được sổ và điểm danh cho đến khi bạn mở lại." },
  reopen: { title: "Mở lại sổ đầu bài", confirm: "Mở lại sổ", description: "Giáo viên sẽ sửa được sổ tuần này. Lần xác nhận cũ và mọi thay đổi vẫn được lưu trong nhật ký." },
  decline: { title: "Từ chối yêu cầu sửa", confirm: "Từ chối", description: "Sổ tuần này vẫn khoá và giáo viên nhận được thông báo." },
};

/** `about`: "Thắm · THCS A · tuần 09–13/11". */
export type PendingDecision = { decision: WeekDecision; key: ClassLogWeekKey; about: string };

/** Asks before Phòng đào tạo confirms, reopens or declines a week; the last two may carry a note to the teacher. */
export function WeekDecisionDialog({ pending: { decision, key, about }, onClose }: { pending: PendingDecision; onClose: () => void }) {
  const [note, setNote] = useState("");
  const decide = useDecideWeek();
  const text = texts[decision];
  return (
    <ErgConfirmDialog confirmLabel={text.confirm} description={text.description} impact={about} loading={decide.isPending} onCancel={onClose} onConfirm={() => decide.mutate({ decision, key, note: note.trim() }, { onSettled: onClose })} open title={text.title}>
      {decision === "approve" ? null : <ErgTextField label="Ghi chú cho giáo viên (không bắt buộc)" onChange={(e) => setNote(e.target.value)} slotProps={{ htmlInput: { maxLength: 500 } }} sx={{ mt: 2 }} value={note} />}
    </ErgConfirmDialog>
  );
}
