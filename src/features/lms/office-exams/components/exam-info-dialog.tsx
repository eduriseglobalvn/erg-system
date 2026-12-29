import { useState } from "react";
import Stack from "@mui/material/Stack";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSelect, ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { APP_META, type ExamInfo, type OfficeApp } from "@/features/lms/office-exams/office-exam-types";

const wholeNumber = (text: string, min: number, max: number) => /^\d+$/.test(text) && Number(text) >= min && Number(text) <= max;

/** Create an exam, or change its name and limits. The app cannot change later: files and rules belong to it. */
export function ExamInfoDialog({ initial, onClose, onSubmit }: { initial?: ExamInfo; onClose: () => void; onSubmit: (info: ExamInfo) => Promise<unknown> }) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [app, setApp] = useState<OfficeApp>(initial?.app ?? "word");
  const [minutes, setMinutes] = useState(String(initial?.minutes ?? 50));
  const [passScore, setPassScore] = useState(String(initial?.passScore ?? 700));
  const [busy, setBusy] = useState(false);
  const minutesOk = wholeNumber(minutes, 1, 600);
  const passOk = wholeNumber(passScore, 0, 1000);
  const submit = async () => {
    setBusy(true);
    try {
      await onSubmit({ title: title.trim(), app, course: initial?.course ?? APP_META[app].course, minutes: Number(minutes), passScore: Number(passScore) });
      onClose();
    } catch {
      setBusy(false); // the shared toast has told why; the form stays as typed
    }
  };
  return (
    <ErgDialog
      actions={
        <>
          <ErgButton onClick={onClose} variant="text">Huỷ</ErgButton>
          <ErgButton disabled={!title.trim() || !minutesOk || !passOk} form="office-exam-info" loading={busy} type="submit">{initial ? "Lưu" : "Tạo đề"}</ErgButton>
        </>
      }
      onClose={onClose}
      open
      title={initial ? "Thông tin đề" : "Tạo đề thực hành Office"}
    >
      <Stack component="form" id="office-exam-info" onSubmit={(event) => { event.preventDefault(); void submit(); }} spacing={2}>
        <ErgTextField autoFocus label="Tên đề" onChange={(event) => setTitle(event.target.value)} slotProps={{ htmlInput: { maxLength: 240 } }} value={title} />
        <ErgSelect
          disabled={Boolean(initial)}
          helperText={initial ? "Không đổi được sau khi tạo, vì file và điều kiện chấm đi theo ứng dụng." : undefined}
          label="Ứng dụng"
          onChange={(event) => setApp(event.target.value as OfficeApp)}
          options={(Object.keys(APP_META) as OfficeApp[]).map((value) => ({ value, label: APP_META[value].course }))}
          value={app}
        />
        <Stack direction={{ sm: "row" }} spacing={2}>
          <ErgTextField error={!minutesOk} helperText={minutesOk ? "Chỉ tính khi làm Kiểm tra" : "Nhập số phút từ 1 đến 600"} label="Thời gian (phút)" onChange={(event) => setMinutes(event.target.value)} slotProps={{ htmlInput: { inputMode: "numeric" } }} value={minutes} />
          <ErgTextField error={!passOk} helperText={passOk ? "Thang 1000, như thi MOS" : "Nhập điểm từ 0 đến 1000"} label="Điểm đạt" onChange={(event) => setPassScore(event.target.value)} slotProps={{ htmlInput: { inputMode: "numeric" } }} value={passScore} />
        </Stack>
      </Stack>
    </ErgDialog>
  );
}
