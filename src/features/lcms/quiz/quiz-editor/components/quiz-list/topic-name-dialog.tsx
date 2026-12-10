import Box from "@mui/material/Box";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";

/** Name a new topic (`initial` empty) or rename one. */
export function TopicNameDialog({ initial, busy, onCancel, onSave }: { initial: string; busy: boolean; onCancel: () => void; onSave: (label: string) => void }) {
  const [label, setLabel] = useState(initial);
  const name = label.trim();
  const creating = !initial;
  return (
    <ErgDialog
      actions={
        <>
          <ErgButton disabled={busy} onClick={onCancel} variant="text">Huỷ</ErgButton>
          <ErgButton disabled={!name || name === initial} form="topic-name-form" loading={busy} type="submit">
            {creating ? "Tạo chủ đề" : "Lưu"}
          </ErgButton>
        </>
      }
      description={creating ? "Chủ đề mới thuộc Level đang chọn, dùng cho bộ câu hỏi riêng (vd. nhập từ Excel)." : undefined}
      onClose={busy ? undefined : onCancel}
      open
      title={creating ? "Thêm chủ đề" : "Đổi tên chủ đề"}
    >
      <Box component="form" id="topic-name-form" onSubmit={(event) => { event.preventDefault(); if (name && name !== initial) onSave(name); }} sx={{ pt: 1 }}>
        <ErgTextField autoFocus label="Tên chủ đề" onChange={(event) => setLabel(event.target.value)} slotProps={{ htmlInput: { maxLength: 255 } }} value={label} />
      </Box>
    </ErgDialog>
  );
}
