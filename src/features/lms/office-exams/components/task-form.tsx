import { useRef, useState } from "react";
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import FormatBoldRoundedIcon from "@mui/icons-material/FormatBoldRounded";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { Card, InstructionText } from "./exam-parts";
import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import type { ExamTask } from "@/features/lms/office-exams/office-exam-types";

type TaskFormProps = {
  count: number;
  index: number;
  onChange: (next: Partial<ExamTask>) => void;
  onMove: (by: number) => void;
  onRemove: () => void;
  projectNumber: number;
  skills: string[];
  task: ExamTask;
};

export function TaskForm({ count, index, onChange, onMove, onRemove, projectNumber, skills, task }: TaskFormProps) {
  const text = useRef<HTMLTextAreaElement>(null);
  const [removing, setRemoving] = useState(false);
  const bold = () => {
    const box = text.current;
    if (!box || box.selectionStart === box.selectionEnd) return box?.focus();
    const { selectionEnd: end, selectionStart: start } = box;
    onChange({ text: `${task.text.slice(0, start)}**${task.text.slice(start, end)}**${task.text.slice(end)}` });
  };
  return (
    <Card label={`Nhiệm vụ ${index + 1}`} spot="text">
      <Stack direction="row" sx={{ alignItems: "center" }}>
        <Typography component="h2" sx={{ flex: 1 }} variant="h6">Project {projectNumber} · Nhiệm vụ {index + 1}</Typography>
        <ErgIconButton disabled={index === 0} label="Đưa nhiệm vụ lên" onClick={() => onMove(-1)} size="small"><ArrowUpwardRoundedIcon fontSize="small" /></ErgIconButton>
        <ErgIconButton disabled={index === count - 1} label="Đưa nhiệm vụ xuống" onClick={() => onMove(1)} size="small"><ArrowDownwardRoundedIcon fontSize="small" /></ErgIconButton>
        <ErgIconButton label="Xoá nhiệm vụ" onClick={() => setRemoving(true)} size="small"><DeleteOutlineRoundedIcon fontSize="small" /></ErgIconButton>
      </Stack>
      <Stack spacing={2} sx={{ mt: 1.5 }}>
        <Box>
          <ErgTextField autoFocus={!task.text} inputRef={text} helperText="Bôi đen chữ rồi bấm “In đậm” hoặc Ctrl+B để học sinh dễ thấy" label="Yêu cầu hiện cho học sinh" minRows={3} multiline onChange={(event) => onChange({ text: event.target.value })} onKeyDown={(event) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "b") { event.preventDefault(); bold(); } }} value={task.text} />
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 0.5 }}>
            <ErgButton onClick={bold} onMouseDown={(event) => event.preventDefault()} size="small" startIcon={<FormatBoldRoundedIcon />} variant="text">In đậm</ErgButton>
          </Stack>
          {task.text.includes("**") ? (
            <Typography sx={{ bgcolor: "background.default", borderRadius: 1, p: 1.25 }} variant="body2"><Box component="span" sx={{ color: "text.secondary" }}>Học sinh thấy: </Box><InstructionText text={task.text} /></Typography>
          ) : null}
        </Box>
        <Autocomplete freeSolo inputValue={task.skill} onInputChange={(_, skill, reason) => { if (reason !== "reset") onChange({ skill: skill.slice(0, 120) }); }} onChange={(_, skill) => onChange({ skill: skill ?? "" })} options={skills} renderInput={(params) => <ErgTextField {...params} helperText="Báo cáo điểm gom kết quả theo nhóm này" label="Nhóm kỹ năng" />} value={task.skill} />
        <ErgTextField helperText="Chỉ hiện khi Luyện tập, không hiện khi Kiểm tra" label="Trợ giúp" minRows={2} multiline onChange={(event) => onChange({ help: event.target.value })} placeholder="Ví dụ: Home › Clipboard › Copy, rồi Paste." value={task.help} />
      </Stack>
      <ErgConfirmDialog confirmLabel="Xoá nhiệm vụ" description="Yêu cầu và điều kiện chấm của nhiệm vụ này bị xoá." destructive onCancel={() => setRemoving(false)} onConfirm={() => { setRemoving(false); onRemove(); }} open={removing} title={`Xoá nhiệm vụ ${index + 1}?`} />
    </Card>
  );
}
