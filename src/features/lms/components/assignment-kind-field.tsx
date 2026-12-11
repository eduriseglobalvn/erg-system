import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormLabel from "@mui/material/FormLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { ASSIGNMENT_KIND_OPTIONS, type AssignmentKind, type ReassignPreview, reassignNotice } from "@/features/lms/components/assignment-kind";

/** "Loại bài": Luyện tập / Kiểm tra, each with its one-line rule so the teacher knows what students get. */
export function AssignmentKindField({ kind, onChange }: { kind: AssignmentKind; onChange: (kind: AssignmentKind) => void }) {
  return (
    <FormControl component="fieldset" sx={{ gridColumn: "1 / -1" }}>
      <FormLabel component="legend" sx={{ mb: 0.5 }}>Loại bài</FormLabel>
      <RadioGroup onChange={(event) => onChange(event.target.value as AssignmentKind)} value={kind}>
        {ASSIGNMENT_KIND_OPTIONS.map((option) => (
          <FormControlLabel
            control={<Radio size="small" />}
            key={option.value}
            label={
              <Box sx={{ py: 0.5 }}>
                <Typography variant="body2" sx={{ fontWeight: "fontWeightMedium" }}>{option.label}</Typography>
                <Typography color="text.secondary" variant="caption">{option.description}</Typography>
              </Box>
            }
            sx={{ alignItems: "flex-start", mr: 0, "& .MuiRadio-root": { pt: 0.75 } }}
            value={option.value}
          />
        ))}
      </RadioGroup>
    </FormControl>
  );
}

/** Compact "Luyện tập | Kiểm tra" for the desktop setup row; each kind's rule stays in the info tooltip. */
export function AssignmentKindToggle({ kind, onChange }: { kind: AssignmentKind; onChange: (kind: AssignmentKind) => void }) {
  return (
    <Box sx={{ alignItems: "center", display: "flex", gap: 0.5 }}>
      <ToggleButtonGroup
        aria-label="Loại bài"
        color="primary"
        exclusive
        fullWidth
        onChange={(_, next: AssignmentKind | null) => next && onChange(next)}
        size="small"
        value={kind}
      >
        {ASSIGNMENT_KIND_OPTIONS.map((option) => (
          <ToggleButton key={option.value} sx={{ whiteSpace: "nowrap" }} value={option.value}>{option.label}</ToggleButton>
        ))}
      </ToggleButtonGroup>
      <InfoTip text={ASSIGNMENT_KIND_OPTIONS.map((option) => `${option.label}: ${option.description}`).join("\n\n")} />
    </Box>
  );
}

/** Small "i" icon whose tooltip carries an explanation too long for the label itself. */
export function InfoTip({ text }: { text: string }) {
  return (
    <Tooltip arrow slotProps={{ tooltip: { sx: { whiteSpace: "pre-line" } } }} title={text}>
      <InfoOutlinedIcon aria-label={text} color="action" fontSize="small" tabIndex={0} />
    </Tooltip>
  );
}

/** Warns that re-assigning a package to the same class makes a separate, numbered assignment (owner rule 02/12/2026). */
export function ReassignNotice({ classLabel, preview }: { classLabel: string; preview: ReassignPreview | null | undefined }) {
  const notice = reassignNotice(preview, classLabel);
  if (!notice) return null;
  return (
    <Alert severity="info" sx={{ gridColumn: "1 / -1" }}>
      <AlertTitle>{notice.heading}</AlertTitle>
      {notice.body}
    </Alert>
  );
}
