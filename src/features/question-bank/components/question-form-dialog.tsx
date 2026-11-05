import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import TextField from "@mui/material/TextField";
import type { QuestionBankCopy } from "./question-bank-copy";
import { SelectControl } from "./question-bank-primitives";
import type { QuestionFormDraft, QuestionFormMode } from "./question-bank-workspace-types";

export function QuestionFormDialog({
  copy,
  draft,
  mode,
  onChange,
  onClose,
  onSubmit,
  saving,
}: {
  copy: QuestionBankCopy;
  draft: QuestionFormDraft;
  mode: QuestionFormMode;
  onChange: (draft: QuestionFormDraft) => void;
  onClose: () => void;
  onSubmit: () => void;
  saving: boolean;
}) {
  const update = <K extends keyof QuestionFormDraft>(key: K, value: QuestionFormDraft[K]) => {
    onChange({ ...draft, [key]: value });
  };

  return (
    <Dialog open onClose={saving ? undefined : onClose} fullWidth maxWidth="md">
      <DialogTitle>{mode === "edit" ? copy.editQuestionTitle : copy.createQuestionTitle}</DialogTitle>
      <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: "16px !important" }}>
        <TextField
          label={copy.questionStemLabel}
          value={draft.stem}
          onChange={(event) => update("stem", event.target.value)}
          fullWidth
          required
          multiline
          minRows={2}
        />
        <TextField
          label={copy.questionObjectiveLabel}
          value={draft.objective}
          onChange={(event) => update("objective", event.target.value)}
          fullWidth
          multiline
          minRows={2}
        />
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { sm: "repeat(3, 1fr)" } }}>
          <SelectControl
            label={copy.questionTypeLabel}
            value={draft.type}
            onChange={(value) => update("type", value as QuestionFormDraft["type"])}
            options={[
              { value: "multiple-choice", label: "Multiple choice" },
              { value: "multiple-response", label: "Multiple response" },
              { value: "true-false", label: "True/false" },
              { value: "short-answer", label: "Short answer" },
            ]}
          />
          <SelectControl
            label={copy.questionDifficultyLabel}
            value={draft.difficulty}
            onChange={(value) => update("difficulty", value as QuestionFormDraft["difficulty"])}
            options={[
              { value: "core", label: copy.difficulty.core },
              { value: "stretch", label: copy.difficulty.stretch },
              { value: "challenge", label: copy.difficulty.challenge },
            ]}
          />
          <SelectControl
            label={copy.questionStatusLabel}
            value={draft.status}
            onChange={(value) => update("status", value as QuestionFormDraft["status"])}
            options={[
              { value: "ready", label: copy.status.ready },
              { value: "reviewing", label: copy.status.reviewing },
              { value: "pilot", label: copy.status.pilot },
            ]}
          />
        </Box>
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { sm: "1fr 1fr" } }}>
          <TextField label="A" value={draft.choiceA} onChange={(event) => update("choiceA", event.target.value)} fullWidth />
          <TextField label="B" value={draft.choiceB} onChange={(event) => update("choiceB", event.target.value)} fullWidth />
          <TextField label="C" value={draft.choiceC} onChange={(event) => update("choiceC", event.target.value)} fullWidth />
          <TextField label="D" value={draft.choiceD} onChange={(event) => update("choiceD", event.target.value)} fullWidth />
        </Box>
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { sm: "180px minmax(0,1fr)" } }}>
          <TextField
            label={copy.questionAnswerLabel}
            value={draft.answer}
            onChange={(event) => update("answer", event.target.value)}
            fullWidth
          />
          <TextField
            label={copy.questionTagsLabel}
            value={draft.tagsText}
            onChange={(event) => update("tagsText", event.target.value)}
            fullWidth
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose} disabled={saving}>{copy.cancel}</Button>
        <Button onClick={onSubmit} disabled={saving || !draft.stem.trim()} variant="contained">
          {saving ? copy.savingQuestion : copy.saveQuestion}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function QuestionBankSyncNotice({ detail, message }: { detail: string; message: string }) {
  return (
    <Box
      role="alert"
      sx={{ borderRadius: 2, border: 1, borderColor: "warning.main", bgcolor: "warning.light", px: 2, py: 1.5 }}
    >
      <Typography variant="subtitle2">{message}</Typography>
      <Typography variant="caption" sx={{ display: "block", mt: 0.5 }}>{detail}</Typography>
    </Box>
  );
}

export function LabeledNumberField({
  disabled,
  label,
  onChange,
  value,
}: {
  disabled?: boolean;
  label: string;
  onChange: (value: number) => void;
  value: number;
}) {
  return (
    <TextField
      disabled={disabled}
      fullWidth
      label={label}
      type="number"
      size="small"
      value={Number.isFinite(value) ? value : 0}
      onChange={(event) => onChange(Number(event.target.value))}
      sx={{
        "& .MuiOutlinedInput-root": {
          bgcolor: "#fff",
          borderRadius: 2,
          boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
        },
        "& .MuiInputLabel-root": {
          fontSize: 12,
          fontWeight: 600,
        },
      }}
    />
  );
}

