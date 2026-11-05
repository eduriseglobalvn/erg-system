import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import CloseIcon from "@mui/icons-material/Close";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import { ErgSelect } from "@/components/erg-mui";
import type { ReactNode } from "react";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";

import type { CreateQuizFromBankOptions } from "@/features/lcms/create-quiz-from-bank";
import { getQuestionBankPackageTotalPoints } from "@/features/question-bank/api/question-bank-to-quiz";
import type { QuestionBankQuestion } from "@/features/question-bank/types/question-bank-types";

export type QuizCreateDraft = {
  title: string;
  kind: "train" | "test";
  timeLimitEnabled: boolean;
  timeLimitMinutes: number;
  passingScoreMode: "percent" | "points";
  passingRate: number;
  passingScorePoints: number;
  templateLayout: NonNullable<CreateQuizFromBankOptions["templateLayout"]>;
  playerSize: NonNullable<CreateQuizFromBankOptions["playerSize"]>;
  shuffleQuestions: boolean;
  shuffleAnswers: boolean;
};

export type QuizCreatePackageDialogCopy = {
  cancel: string;
  close: string;
  createQuizConfirm: string;
  createQuizDialogDescription: (count: number) => string;
  createQuizDialogTitle: string;
  noTimeLimitLabel: string;
  packageInfoTitle: string;
  packagePreviewDescription: (count: number) => string;
  packagePreviewTitle: string;
  packageSettingsTitle: string;
  passingPointsLabel: string;
  passingRateLabel: string;
  passingScoreMode: Record<QuizCreateDraft["passingScoreMode"], string>;
  passingScoreModeLabel: string;
  playerSize: Record<QuizCreateDraft["playerSize"], string>;
  playerSizeLabel: string;
  pointsValue: (points: number) => string;
  quizKind: Record<QuizCreateDraft["kind"], string>;
  quizKindLabel: string;
  quizTitleLabel: string;
  requiredPointsPreviewLabel: string;
  selectedQuestionCount: string;
  shuffleAnswersLabel: string;
  shuffleQuestionsLabel: string;
  status: Record<QuestionBankQuestion["status"], string>;
  templateLayout: Record<QuizCreateDraft["templateLayout"], string>;
  templateLayoutLabel: string;
  timeLimitLabel: string;
  totalPointsLabel: string;
};

export function QuizPackageDialogShell({
  actions,
  badges,
  children,
  closeLabel,
  description,
  onClose,
  title,
}: {
  actions?: ReactNode;
  badges?: ReactNode;
  children: ReactNode;
  closeLabel: string;
  description: ReactNode;
  onClose: () => void;
  title: ReactNode;
}) {
  return (
    <Dialog
      open
      onClose={onClose}
      maxWidth={false}
      slotProps={{
        paper: {
          sx: {
            width: "min(980px, calc(100vw - 32px))",
            maxWidth: "980px",
            minWidth: 0,
            maxHeight: "calc(100vh - 104px)",
            margin: 0,
            overflow: "hidden",
            borderRadius: 2,
            border: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
          },
        },
      }}
    >
      <DialogTitle sx={{ position: "relative", borderBottom: 1, borderColor: "divider", px: 3.5, py: 2.5, pr: 8 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ justifyContent: "space-between", alignItems: { md: "flex-start" } }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography component="div" variant="h6">{title}</Typography>
            <Typography component="div" variant="body2" sx={{ mt: 0.5, color: "text.secondary" }}>{description}</Typography>
          </Box>
          {badges ? <Stack direction="row" spacing={1} useFlexGap sx={{ flexShrink: 0, flexWrap: "wrap", alignItems: "center", pr: 0.5 }}>{badges}</Stack> : null}
        </Stack>
        <IconButton
          aria-label={closeLabel}
          onClick={onClose}
          size="small"
          sx={{ position: "absolute", right: 20, top: 20, border: 1, borderColor: "divider", "&:hover": { color: "error.main", borderColor: "error.main" } }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ bgcolor: "background.default", px: 3.5, py: 2.5 }}>{children}</DialogContent>
      {actions ? (
        <DialogActions sx={{ minHeight: 72, alignItems: "center", borderTop: 1, borderColor: "divider", bgcolor: "background.paper", px: 3, py: 0 }}>
          {actions}
        </DialogActions>
      ) : null}
    </Dialog>
  );
}

const cardSx = { border: 1, borderColor: "divider", borderRadius: 2, bgcolor: "background.paper", boxShadow: 1 } as const;
const captionSx = { display: "block", color: "text.secondary" } as const;

export function QuizCreatePackageDialog({
  copy,
  draft,
  questions,
  submitLabel,
  title,
  description,
  onChange,
  onClose,
  onSubmit,
}: {
  copy: QuizCreatePackageDialogCopy;
  draft: QuizCreateDraft;
  questions: QuestionBankQuestion[];
  submitLabel?: string;
  title?: string;
  description?: string;
  onChange: (draft: QuizCreateDraft) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const questionCount = questions.length;
  const totalPoints = getQuestionBankPackageTotalPoints(questions);
  const passingPoints =
    draft.passingScoreMode === "points"
      ? draft.passingScorePoints
      : Math.round(totalPoints * (draft.passingRate / 100) * 100) / 100;

  return (
    <QuizPackageDialogShell
      closeLabel={copy.close}
      description={description ?? copy.createQuizDialogDescription(questionCount)}
      onClose={onClose}
      title={title ?? copy.createQuizDialogTitle}
      actions={
        <>
          <Button variant="outlined" onClick={onClose}>{copy.cancel}</Button>
          <Button variant="contained" onClick={onSubmit} disabled={!draft.title.trim() || questionCount === 0}>
            {submitLabel ?? copy.createQuizConfirm}
          </Button>
        </>
      }
    >
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "minmax(0,0.95fr) minmax(0,1.05fr)" } }}>
        <Stack spacing={2}>
          <Box sx={{ ...cardSx, p: 2 }}>
            <Typography variant="caption" sx={{ ...captionSx, mb: 1.5, textTransform: "uppercase" }}>{copy.packageInfoTitle}</Typography>
            <TextField
              autoFocus
              fullWidth
              label={copy.quizTitleLabel}
              value={draft.title}
              onChange={(event) => onChange({ ...draft, title: event.target.value })}
            />
            <Box sx={{ mt: 2 }}>
              <Typography variant="caption" sx={{ ...captionSx, mb: 1, textTransform: "uppercase" }}>{copy.quizKindLabel}</Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
                {(["train", "test"] as const).map((kind) => (
                  <Button
                    key={kind}
                    variant={draft.kind === kind ? "contained" : "outlined"}
                    onClick={() => onChange({ ...draft, kind })}
                    sx={{ height: 44 }}
                  >
                    {copy.quizKind[kind]}
                  </Button>
                ))}
              </Box>
            </Box>
          </Box>

          <Box sx={{ ...cardSx, p: 2 }}>
            <Typography variant="caption" sx={{ ...captionSx, mb: 1.5, textTransform: "uppercase" }}>{copy.packageSettingsTitle}</Typography>
            <Box sx={{ mb: 2, display: "grid", gap: 1, gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" } }}>
              <MetricTile label={copy.totalPointsLabel} value={copy.pointsValue(totalPoints)} />
              <MetricTile label={copy.selectedQuestionCount} value={String(questionCount)} />
              <MetricTile label={copy.requiredPointsPreviewLabel} value={copy.pointsValue(passingPoints)} />
            </Box>
            <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
              <Stack spacing={1}>
                <NumberField
                  disabled={!draft.timeLimitEnabled}
                  label={copy.timeLimitLabel}
                  value={draft.timeLimitMinutes}
                  onChange={(value) => onChange({ ...draft, timeLimitMinutes: value })}
                />
                <PackageToggle
                  checked={!draft.timeLimitEnabled}
                  label={copy.noTimeLimitLabel}
                  onChange={(checked) => onChange({ ...draft, timeLimitEnabled: !checked })}
                />
              </Stack>
              <Stack spacing={1}>
                <SelectField
                  label={copy.passingScoreModeLabel}
                  value={draft.passingScoreMode}
                  onChange={(value) => onChange({ ...draft, passingScoreMode: value as QuizCreateDraft["passingScoreMode"] })}
                  options={[
                    { value: "percent", label: copy.passingScoreMode.percent },
                    { value: "points", label: copy.passingScoreMode.points },
                  ]}
                />
                {draft.passingScoreMode === "points" ? (
                  <NumberField
                    label={copy.passingPointsLabel}
                    value={draft.passingScorePoints}
                    onChange={(value) => onChange({ ...draft, passingScorePoints: value })}
                  />
                ) : (
                  <NumberField
                    label={copy.passingRateLabel}
                    value={draft.passingRate}
                    onChange={(value) => onChange({ ...draft, passingRate: value })}
                  />
                )}
              </Stack>
              <SelectField
                label={copy.templateLayoutLabel}
                value={draft.templateLayout}
                onChange={(value) => onChange({ ...draft, templateLayout: value as QuizCreateDraft["templateLayout"] })}
                options={[
                  { value: "classic", label: copy.templateLayout.classic },
                  { value: "focus", label: copy.templateLayout.focus },
                  { value: "split", label: copy.templateLayout.split },
                ]}
              />
              <SelectField
                label={copy.playerSizeLabel}
                value={draft.playerSize}
                onChange={(value) => onChange({ ...draft, playerSize: value as QuizCreateDraft["playerSize"] })}
                options={[
                  { value: "standard", label: copy.playerSize.standard },
                  { value: "wide", label: copy.playerSize.wide },
                ]}
              />
            </Box>
            <Box sx={{ mt: 2, display: "grid", gap: 1, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
              <PackageToggle
                checked={draft.shuffleQuestions}
                label={copy.shuffleQuestionsLabel}
                onChange={(checked) => onChange({ ...draft, shuffleQuestions: checked })}
              />
              <PackageToggle
                checked={draft.shuffleAnswers}
                label={copy.shuffleAnswersLabel}
                onChange={(checked) => onChange({ ...draft, shuffleAnswers: checked })}
              />
            </Box>
          </Box>
        </Stack>

        <Box sx={cardSx}>
          <Box sx={{ borderBottom: 1, borderColor: "divider", px: 2.5, py: 2 }}>
            <Typography variant="subtitle2">{copy.packagePreviewTitle}</Typography>
            <Typography variant="caption" sx={{ ...captionSx, mt: 0.25 }}>{copy.packagePreviewDescription(questionCount)}</Typography>
          </Box>
          <Box sx={{ maxHeight: "min(60vh, 620px)", overflowY: "auto" }}>
            {questions.map((question, index) => (
              <Box key={question.id} sx={{ px: 2.5, py: 1.75, borderTop: index === 0 ? 0 : 1, borderColor: "divider" }}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
                  <Box
                    component="span"
                    sx={{ mt: 0.25, display: "grid", width: 28, height: 28, flexShrink: 0, placeItems: "center", borderRadius: "50%", bgcolor: "info.light", color: "info.main", typography: "caption", fontWeight: "fontWeightBold" }}
                  >
                    {index + 1}
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: "fontWeightBold", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}
                    >
                      {question.stem}
                    </Typography>
                    <Stack direction="row" spacing={0.75} useFlexGap sx={{ mt: 0.5, flexWrap: "wrap" }}>
                      <ErgStatusChip label={question.categoryLabel} tone="neutral" />
                      <ErgStatusChip label={copy.status[question.status]} tone="success" />
                    </Stack>
                  </Box>
                </Stack>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    </QuizPackageDialogShell>
  );
}

function PackageToggle({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Box
      component="label"
      sx={{
        display: "flex", minHeight: 44, cursor: "pointer", alignItems: "center", justifyContent: "space-between", gap: 1.5,
        border: 1, borderColor: "divider", borderRadius: 1.5, bgcolor: "background.default", px: 1.5, py: 1,
        typography: "body2", fontWeight: "fontWeightMedium",
        "&:hover": { borderColor: "primary.main" },
      }}
    >
      <span>{label}</span>
      <Checkbox size="small" checked={checked} onChange={(event) => onChange(event.target.checked)} sx={{ p: 0 }} />
    </Box>
  );
}

function MetricTile({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1.5, bgcolor: "background.default", px: 1.5, py: 1.25 }}>
      <Typography variant="caption" sx={{ ...captionSx, textTransform: "uppercase" }}>{label}</Typography>
      <Typography variant="subtitle1" sx={{ mt: 0.5 }}>{value}</Typography>
    </Box>
  );
}

function NumberField({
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
      size="small"
      type="number"
      value={Number.isFinite(value) ? value : 0}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  );
}

function SelectField({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  value: string;
}) {
  return (
    <ErgSelect
      size="small"
      label={label}
      value={value}
      onChange={(event) => onChange(String(event.target.value))}
      options={options}
    />
  );
}
