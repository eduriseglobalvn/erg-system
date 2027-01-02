import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { SxProps, Theme } from "@mui/material/styles";

import type { Spot } from "@/features/lms/office-exams/office-exam-rules";
import { APP_META, STATE_META, type DraftState, type OfficeApp } from "@/features/lms/office-exams/office-exam-types";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** The app's own colour, as students know it from the Office icons. */
export function AppTile({ app, size = 32 }: { app: OfficeApp; size?: number }) {
  return (
    <Box
      aria-hidden
      component="span"
      sx={{ alignItems: "center", bgcolor: t.office[app], borderRadius: `${t.radius.control}px`, color: "common.white", display: "inline-flex", flex: "none", height: size, justifyContent: "center", typography: "subtitle1", width: size }}
    >
      {APP_META[app].letter}
    </Box>
  );
}

export const StateChip = ({ state }: { state: DraftState }) => <ErgStatusChip label={STATE_META[state].label} tone={STATE_META[state].tone} />;

export function ExamPage({ actions, back, children, description, title }: { actions?: ReactNode; back?: ReactNode; children: ReactNode; description?: ReactNode; title: ReactNode }) {
  return (
    <Stack spacing={2} sx={{ minWidth: 0, pb: 3, pt: { md: 3, xs: 2 }, px: { md: 4, xs: 2 } }}>
      <Box>
        {back}
        <Box sx={{ alignItems: "flex-start", display: "flex", flexWrap: "wrap", gap: 2, justifyContent: "space-between" }}>
          <Box sx={{ flex: "1 1 320px", minWidth: 0 }}>
            <Typography component="h1" sx={{ alignItems: "center", display: "flex", gap: 1.25, overflowWrap: "anywhere", ...t.type.pageTitle, "& > *": { flex: "none" } }}>
              {title}
            </Typography>
            {description ? <Typography component="div" sx={{ color: "text.secondary", ...t.type.pageLead, mt: 0.25 }}>{description}</Typography> : null}
          </Box>
          {actions ? <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }} useFlexGap>{actions}</Stack> : null}
        </Box>
      </Box>
      {children}
    </Stack>
  );
}

/** `spot` names the card so the editor can bring it into view. */
export function Card({ children, component = "section", label, spot, sx }: { children: ReactNode; component?: "section" | "nav" | "aside"; label: string; spot?: Spot; sx?: SxProps<Theme> }) {
  return (
    <Paper aria-label={label} component={component} data-spot={spot} sx={[{ borderRadius: `${t.radius.card}px`, minWidth: 0, p: 2 }, ...(Array.isArray(sx) ? sx : [sx])]} variant="outlined">
      {children}
    </Paper>
  );
}

/** An instruction as the student sees it: **double stars** are bold. */
export function InstructionText({ text }: { text: string }) {
  return <>{text.split("**").map((part, index) => (index % 2 ? <strong key={index}>{part}</strong> : part))}</>;
}

export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} MB`;

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { download: name, href: url }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
