import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import FactCheckRoundedIcon from "@mui/icons-material/FactCheckRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import { ASSIGNMENT_KIND_OPTIONS, type AssignmentKind, type ReassignPreview, reassignNotice } from "@/features/lms/components/assignment-kind";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const KIND_ICON = { testing: <FactCheckRoundedIcon />, training: <MenuBookRoundedIcon /> } as const;

/** "Loại bài" as two cards, each with its rule in full so the teacher knows what students get. */
export function AssignmentKindCards({ kind, onChange }: { kind: AssignmentKind; onChange: (kind: AssignmentKind) => void }) {
  return (
    <Box aria-label="Loại bài" role="radiogroup" sx={{ display: "grid", gap: 1.25, gridTemplateColumns: { sm: "repeat(2, minmax(0, 1fr))", xs: "minmax(0, 1fr)" } }}>
      {ASSIGNMENT_KIND_OPTIONS.map((option) => {
        const on = option.value === kind;
        return (
          <ButtonBase
            aria-checked={on}
            aria-label={option.label}
            key={option.value}
            onClick={() => onChange(option.value)}
            role="radio"
            sx={{ alignItems: "flex-start", bgcolor: on ? t.color.primarySofter : "background.paper", border: `1px solid ${on ? t.color.primary : t.color.border}`, borderRadius: `${t.radius.control}px`, boxShadow: on ? `inset 0 0 0 1px ${t.color.primary}` : "none", gap: 1.5, justifyContent: "flex-start", p: 1.75, textAlign: "left" }}
          >
            <Box aria-hidden sx={{ color: on ? "primary.main" : "text.secondary", display: "flex" }}>{KIND_ICON[option.value]}</Box>
            <Box component="span">
              <Typography component="span" sx={{ display: "block" }} variant="subtitle2">{option.label}</Typography>
              <Typography color="text.secondary" component="span" sx={{ display: "block", mt: 0.25 }} variant="caption">{option.description}</Typography>
            </Box>
          </ButtonBase>
        );
      })}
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
