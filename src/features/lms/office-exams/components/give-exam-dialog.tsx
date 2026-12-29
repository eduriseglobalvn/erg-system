import { useState } from "react";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormGroup from "@mui/material/FormGroup";
import FormLabel from "@mui/material/FormLabel";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSelect, ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { giveOfficeExam, officeExamKeys, publishOfficeExam } from "@/features/lms/office-exams/office-exam-api";
import type { ExamDraftSummary } from "@/features/lms/office-exams/office-exam-types";

export type LmsClassOption = { id: string; className: string };

/** Gives a ready exam to classes. The students' package is refreshed first, so what they get is what was tried. */
export function GiveExamDialog({ classes, exam, onClose, selectedClassId }: { classes: LmsClassOption[]; exam: ExamDraftSummary; onClose: () => void; selectedClassId?: string }) {
  const client = useQueryClient();
  const [classIds, setClassIds] = useState<string[]>(selectedClassId ? [selectedClassId] : []);
  const [kind, setKind] = useState<"training" | "testing">("training");
  const [due, setDue] = useState("");
  const [openedAt] = useState(() => Date.now());
  const dueInPast = due !== "" && new Date(due).getTime() <= openedAt;
  const give = useMutation({
    mutationFn: async () => {
      if (!exam.publishedCurrent) await publishOfficeExam(exam.id);
      await giveOfficeExam({ classIds, exam, kind, dueAt: due ? new Date(due).toISOString() : "" });
    },
    onSettled: () => client.invalidateQueries({ queryKey: officeExamKeys.root }),
    onSuccess: () => {
      toast.success(`Đã giao “${exam.title}” cho ${classIds.length} lớp`);
      onClose();
    },
  });
  const toggle = (id: string) => setClassIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  return (
    <ErgDialog
      actions={
        <>
          <ErgButton onClick={onClose} variant="text">Huỷ</ErgButton>
          <ErgButton disabled={classIds.length === 0 || dueInPast} loading={give.isPending} onClick={() => give.mutate()}>{classIds.length ? `Giao cho ${classIds.length} lớp` : "Giao cho lớp"}</ErgButton>
        </>
      }
      description="Học sinh thấy bài trong app ERG Exam, mục Bài tập. Máy làm bài cần có Windows và Office."
      onClose={onClose}
      open
      title={`Giao “${exam.title}”`}
    >
      <Stack spacing={2}>
        <FormGroup>
          <FormLabel>Lớp</FormLabel>
          <Stack direction="row" sx={{ flexWrap: "wrap", maxHeight: 200, overflowY: "auto" }} useFlexGap>
            {classes.map((item) => (
              <FormControlLabel control={<Checkbox checked={classIds.includes(item.id)} onChange={() => toggle(item.id)} size="small" />} key={item.id} label={item.className} />
            ))}
          </Stack>
          {classes.length === 0 ? <Typography sx={{ color: "text.secondary" }} variant="body2">Bạn chưa phụ trách lớp nào.</Typography> : null}
        </FormGroup>
        <ErgSelect
          helperText={kind === "testing" ? "Làm một lần, có đồng hồ, không xem được đúng sai khi đang làm." : "Làm bao nhiêu lần cũng được, lấy điểm cao nhất."}
          label="Loại bài"
          onChange={(event) => setKind(event.target.value as "training" | "testing")}
          options={[{ value: "training", label: "Luyện tập" }, { value: "testing", label: "Kiểm tra" }]}
          value={kind}
        />
        <ErgTextField
          error={dueInPast}
          helperText={dueInPast ? "Hạn nộp đã qua" : "Để trống nếu không có hạn"}
          label="Hạn nộp"
          onChange={(event) => setDue(event.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
          type="datetime-local"
          value={due}
        />
      </Stack>
    </ErgDialog>
  );
}
