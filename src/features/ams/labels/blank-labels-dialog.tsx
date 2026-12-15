import { useState } from "react";

import { ErgButton, ErgDialog, ErgTextField } from "@/components/erg-mui";
import { useCreateBlankLabels } from "@/features/ams/api/ams-query";
import type { AmsBlankLabelBatch } from "@/features/ams/api/ams-types";

export const BLANK_MIN = 1;
export const BLANK_MAX = 500;
const A4_SHEET = 24;

/** Asks how many blank labels to print; errors surface through the global mutation toast. */
export function BlankLabelsDialog({ onClose, onCreated, open }: { onClose: () => void; onCreated: (batch: AmsBlankLabelBatch) => void; open: boolean }) {
  const [text, setText] = useState(String(A4_SHEET));
  const create = useCreateBlankLabels();
  const count = Number(text);
  const valid = Number.isInteger(count) && count >= BLANK_MIN && count <= BLANK_MAX;
  const submit = () => create.mutate(count, { onSuccess: (batch) => { onCreated(batch); onClose(); } });
  return (
    <ErgDialog
      actions={
        <>
          <ErgButton onClick={onClose} variant="text">Hủy</ErgButton>
          <ErgButton disabled={!valid} loading={create.isPending} onClick={submit}>Tạo tem</ErgButton>
        </>
      }
      description={`Một tờ A4 có ${A4_SHEET} tem. Dán lên máy cũ rồi quét bằng điện thoại để đăng ký.`}
      onClose={onClose}
      open={open}
      title="In tem trắng"
    >
      <ErgTextField
        error={!valid}
        helperText={`Từ ${BLANK_MIN} đến ${BLANK_MAX} tem`}
        label="Số tem"
        onChange={(e) => setText(e.target.value)}
        slotProps={{ htmlInput: { inputMode: "numeric" } }}
        value={text}
      />
    </ErgDialog>
  );
}
