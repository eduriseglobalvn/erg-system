import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Skeleton from "@mui/material/Skeleton";
import { alpha, type SxProps, type Theme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";

type LcmsTone = "blue" | "violet" | "emerald" | "amber" | "rose" | "slate";

const toneKey = {
  blue: "info",
  violet: "primary",
  emerald: "success",
  amber: "warning",
  rose: "error",
} as const;

function toneColors(theme: Theme, tone: LcmsTone) {
  if (tone === "slate") {
    return { bg: theme.palette.background.paper, border: theme.palette.divider, main: theme.palette.text.secondary };
  }
  const main = theme.palette[toneKey[tone]].main;
  return { bg: alpha(main, 0.06), border: alpha(main, 0.3), main };
}

const iconBoxSx = (tone: LcmsTone) => (theme: Theme) => ({
  bgcolor: "background.paper",
  border: 1,
  borderColor: toneColors(theme, tone).border,
  borderRadius: 1.5,
  color: toneColors(theme, tone).main,
  display: "grid",
  flexShrink: 0,
  height: 40,
  placeItems: "center",
  width: 40,
});

export function LcmsPanel({
  children,
  sx,
  ...props
}: HTMLAttributes<HTMLElement> & { sx?: SxProps<Theme> }) {
  return (
    <Box
      component="section"
      sx={[
        { bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 2, boxShadow: 1 },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...props}
    >
      {children}
    </Box>
  );
}

export function LcmsPanelHeader({
  action,
  eyebrow,
  title,
  description,
  sx,
}: {
  action?: ReactNode;
  eyebrow?: string;
  title: string;
  description?: string;
  sx?: SxProps<Theme>;
}) {
  return (
    <Box
      sx={[
        {
          alignItems: { lg: "center" },
          borderBottom: 1,
          borderColor: "divider",
          display: "flex",
          flexDirection: { xs: "column", lg: "row" },
          gap: 1.5,
          justifyContent: { lg: "space-between" },
          px: { xs: 2, sm: 2.5 },
          py: { xs: 1.5, sm: 2 },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Box sx={{ minWidth: 0 }}>
        {eyebrow ? (
          <Typography color="text.secondary" component="p" sx={{ textTransform: "uppercase" }} variant="caption">
            {eyebrow}
          </Typography>
        ) : null}
        <Typography component="h2" noWrap variant="subtitle1">
          {title}
        </Typography>
        {description ? (
          <Typography color="text.secondary" component="p" sx={{ maxWidth: 768, mt: 0.5 }} variant="caption">
            {description}
          </Typography>
        ) : null}
      </Box>
      {action ? <Box sx={{ alignItems: "center", display: "flex", flexShrink: 0, flexWrap: "wrap", gap: 1 }}>{action}</Box> : null}
    </Box>
  );
}

export function LcmsMetricCard({
  detail,
  icon,
  label,
  tone = "blue",
  value,
}: {
  detail?: string;
  icon?: ReactNode;
  label: string;
  tone?: LcmsTone;
  value: ReactNode;
}) {
  return (
    <Box
      sx={(theme) => ({
        bgcolor: toneColors(theme, tone).bg,
        border: 1,
        borderColor: toneColors(theme, tone).border,
        borderRadius: 2,
        minHeight: 116,
        p: 2,
      })}
    >
      <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1.5, justifyContent: "space-between" }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography color="text.secondary" component="p" noWrap sx={{ textTransform: "uppercase" }} variant="caption">
            {label}
          </Typography>
          <Typography component="div" sx={{ mt: 1 }} variant="h5">
            {value}
          </Typography>
        </Box>
        {icon ? <Box sx={iconBoxSx(tone)}>{icon}</Box> : null}
      </Box>
      {detail ? (
        <Typography
          color="text.secondary"
          component="p"
          sx={{ display: "-webkit-box", mt: 1.5, overflow: "hidden", WebkitBoxOrient: "vertical", WebkitLineClamp: 2 }}
          variant="caption"
        >
          {detail}
        </Typography>
      ) : null}
    </Box>
  );
}

export function LcmsStatusChip({
  children,
  tone = "slate",
  sx,
}: {
  children: ReactNode;
  tone?: LcmsTone;
  sx?: SxProps<Theme>;
}) {
  return (
    <Typography
      component="span"
      sx={[
        (theme: Theme) => ({
          alignItems: "center",
          bgcolor: toneColors(theme, tone).bg,
          border: 1,
          borderColor: toneColors(theme, tone).border,
          borderRadius: 9999,
          color: toneColors(theme, tone).main,
          display: "inline-flex",
          fontWeight: "fontWeightBold",
          minHeight: 24,
          px: 1.25,
          py: 0.25,
        }),
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      variant="caption"
    >
      {children}
    </Typography>
  );
}

export function LcmsActionRow({
  action,
  children,
  icon,
  sx,
  tone = "slate",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  action?: ReactNode;
  icon?: ReactNode;
  sx?: SxProps<Theme>;
  tone?: LcmsTone;
}) {
  return (
    <ButtonBase
      sx={[
        {
          bgcolor: "background.paper",
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          display: "grid",
          gap: 1.5,
          gridTemplateColumns: { sm: "40px minmax(0, 1fr) auto" },
          justifyContent: "stretch",
          p: 1.5,
          textAlign: "left",
          transition: "border-color 150ms, background-color 150ms, box-shadow 150ms",
          width: "100%",
          "&:hover": { bgcolor: "action.hover", boxShadow: 2 },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      type="button"
      {...props}
    >
      {icon ? (
        <Box component="span" sx={iconBoxSx(tone)}>
          {icon}
        </Box>
      ) : null}
      <Box component="span" sx={{ minWidth: 0 }}>
        {children}
      </Box>
      {action ? (
        <Box component="span" sx={{ alignSelf: "start", justifySelf: { xs: "start", sm: "end" } }}>
          {action}
        </Box>
      ) : null}
    </ButtonBase>
  );
}

export function LcmsMiniStat({
  label,
  value,
  tone = "slate",
}: {
  label: string;
  value: ReactNode;
  tone?: LcmsTone;
}) {
  return (
    <Box
      sx={(theme) => ({
        bgcolor: "background.paper",
        border: 1,
        borderColor: "divider",
        borderLeft: 4,
        borderLeftColor: toneColors(theme, tone).main,
        borderRadius: 1.5,
        minWidth: 92,
        px: 1.5,
        py: 1,
      })}
    >
      <Typography color="text.secondary" component="p" sx={{ textTransform: "uppercase" }} variant="caption">
        {label}
      </Typography>
      <Typography component="p" sx={{ mt: 0.25 }} variant="subtitle1">
        {value}
      </Typography>
    </Box>
  );
}

export function LcmsListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <Box sx={{ display: "grid", gap: 1, p: 1 }}>
      {Array.from({ length: rows }).map((_, index) => (
        <Box
          key={index}
          sx={{ alignItems: "center", bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 1.5, display: "flex", gap: 1, p: 1.25 }}
        >
          <Skeleton height={32} sx={{ borderRadius: 1 }} variant="rounded" width={32} />
          <Box sx={{ display: "grid", flex: 1, gap: 1, minWidth: 0 }}>
            <Skeleton height={12} variant="rounded" width="66%" />
            <Skeleton height={10} variant="rounded" width="33%" />
          </Box>
        </Box>
      ))}
    </Box>
  );
}

export const AdminPanel = LcmsPanel;
export const AdminPanelHeader = LcmsPanelHeader;
export const AdminStatusChip = LcmsStatusChip;
export const AdminActionRow = LcmsActionRow;
export const AdminMiniStat = LcmsMiniStat;
export const AdminListSkeleton = LcmsListSkeleton;
