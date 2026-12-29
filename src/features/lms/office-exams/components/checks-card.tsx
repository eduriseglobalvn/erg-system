import { useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { toast } from "sonner";

import { Card } from "./exam-parts";
import { ResultRuleDialog } from "./result-rule-dialog";
import { StepsRuleDialog } from "./steps-rule-dialog";
import { useGradableProperties } from "./use-office-catalog";
import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { checkFromSuggestion, openSuggestions, rankSuggestions, sayCheck } from "@/features/lms/office-exams/office-exam-rules";
import { isStepsCheck, type ExamCheck, type ExamProject, type ExamTask, type OfficeApp } from "@/features/lms/office-exams/office-exam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const FIRST_SUGGESTIONS = 6;

export function ChecksCard({ app, onChange, project, task }: { app: OfficeApp; onChange: (checks: ExamCheck[]) => void; project: ExamProject; task: ExamTask }) {
  const catalog = useGradableProperties(app);
  const [dialog, setDialog] = useState<{ kind: "result" | "steps"; index: number } | null>(null);
  const [showAll, setShowAll] = useState(false);
  const suggestions = rankSuggestions(openSuggestions(project.suggestions, project.tasks), task, catalog);
  const editing = dialog ? task.checks[dialog.index] : undefined;
  const save = (check: ExamCheck) => {
    onChange(editing ? task.checks.map((item, index) => (index === dialog?.index ? check : item)) : [...task.checks, check]);
    setDialog(null);
  };
  const remove = (index: number) => {
    const before = task.checks;
    onChange(before.filter((_, other) => other !== index));
    toast("Đã xoá điều kiện", { action: { label: "Hoàn tác", onClick: () => onChange(before) } });
  };
  return (
    <Card component="aside" label="Điều kiện chấm" spot="checks" sx={{ maxHeight: { lg: "calc(100dvh - 120px)" }, overflowY: { lg: "auto" } }}>
      <Stack direction="row" sx={{ alignItems: "baseline", gap: 1, justifyContent: "space-between" }}>
        <Typography component="h2" variant="h6">Điều kiện chấm</Typography>
        <Typography sx={{ color: "text.secondary" }} variant="caption">đạt khi đúng tất cả</Typography>
      </Stack>
      <Stack spacing={1} sx={{ mt: 1.5 }}>
        {task.checks.length === 0 ? <Typography sx={{ color: "text.secondary" }} variant="body2">Chưa có điều kiện nào, nên app chưa biết khi nào học sinh làm đúng.</Typography> : null}
        {task.checks.map((check, index) => (
          <Box key={`${index}-${check.path}`} sx={{ border: 1, borderColor: "divider", borderRadius: `${t.radius.control}px`, p: 1.25 }}>
            <Stack direction="row" sx={{ alignItems: "center" }}>
              <ErgStatusChip label={isStepsCheck(check) ? "Cách làm" : "Kết quả"} size="small" tone={isStepsCheck(check) ? "info" : "neutral"} />
              <Box sx={{ flex: 1 }} />
              <ErgIconButton label="Sửa điều kiện" onClick={() => setDialog({ index, kind: isStepsCheck(check) ? "steps" : "result" })} size="small"><EditOutlinedIcon fontSize="small" /></ErgIconButton>
              <ErgIconButton label="Xoá điều kiện" onClick={() => remove(index)} size="small"><DeleteOutlineRoundedIcon fontSize="small" /></ErgIconButton>
            </Stack>
            <Typography sx={{ overflowWrap: "anywhere" }} variant="subtitle2">{sayCheck(check, catalog)}</Typography>
            {sayCheck(check, catalog) === check.hint ? null : <Typography sx={{ color: "text.secondary" }} variant="caption">Khi sai: {check.hint}</Typography>}
          </Box>
        ))}
        <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
          <ErgButton onClick={() => setDialog({ index: -1, kind: "result" })} size="small" startIcon={<AddIcon />} variant="outlined">Thêm điều kiện kết quả</ErgButton>
          <ErgButton onClick={() => setDialog({ index: -1, kind: "steps" })} size="small" startIcon={<AddIcon />} variant="outlined">Thêm cách làm</ErgButton>
        </Stack>
      </Stack>
      <Box sx={{ borderTop: 1, borderColor: "divider", mt: 2, pt: 1.5 }}>
        <Typography component="h3" variant="subtitle2">Gợi ý từ file đáp án</Typography>
        <Typography sx={{ color: "text.secondary" }} variant="caption">
          {suggestions.length
            ? "Những chỗ file đáp án khác file gốc mà chưa nhiệm vụ nào dùng. Gợi ý gần với yêu cầu này nhất ở trên."
            : project.suggestions.length
              ? "Đã dùng hết gợi ý của project này."
              : "ERG Exam so hai file trên Office thật khi chạy thử, rồi gợi ý hiện ở đây."}
        </Typography>
        <Stack spacing={0.5} sx={{ mt: 1 }}>
          {(showAll ? suggestions : suggestions.slice(0, FIRST_SUGGESTIONS)).map((item) => (
            <Stack direction="row" key={item.path} spacing={1} sx={{ alignItems: "center" }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ overflowWrap: "anywhere" }} variant="body2">{sayCheck(checkFromSuggestion(item), catalog)}</Typography>
                <Typography sx={{ color: "text.secondary", overflowWrap: "anywhere" }} variant="caption">File gốc: {item.before || "chưa có"}</Typography>
              </Box>
              <ErgButton onClick={() => onChange([...task.checks, checkFromSuggestion(item)])} size="small" variant="text">Dùng</ErgButton>
            </Stack>
          ))}
          {suggestions.length > FIRST_SUGGESTIONS ? <ErgButton onClick={() => setShowAll(!showAll)} size="small" variant="text">{showAll ? "Thu gọn" : `Xem cả ${suggestions.length} gợi ý`}</ErgButton> : null}
        </Stack>
      </Box>
      {dialog?.kind === "result" ? <ResultRuleDialog catalog={catalog} initial={editing && !isStepsCheck(editing) ? editing : undefined} onClose={() => setDialog(null)} onSave={save} /> : null}
      {dialog?.kind === "steps" ? <StepsRuleDialog app={app} initial={editing && isStepsCheck(editing) ? editing : undefined} onClose={() => setDialog(null)} onSave={save} /> : null}
    </Card>
  );
}
