import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import type { SxProps, Theme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";

type DashboardPageShellProps = {
  badge?: string;
  title: string;
  description?: string;
  breadcrumbs?: string[];
  actions?: ReactNode;
  headerContent?: ReactNode;
  hideHeader?: boolean;
  contentSx?: SxProps<Theme>;
  children: ReactNode;
};

type DashboardSectionCardProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  sx?: SxProps<Theme>;
  children: ReactNode;
};

export function DashboardPageShell({
  actions,
  badge,
  breadcrumbs,
  children,
  contentSx,
  description,
  headerContent,
  hideHeader = false,
  title,
}: DashboardPageShellProps) {
  return (
    <Box sx={{ bgcolor: "background.default", height: "100%", overflowY: "auto" }}>
      <Box
        sx={[
          {
            display: "flex",
            flexDirection: "column",
            gap: 2,
            maxWidth: 1560,
            mx: "auto",
            px: { xs: 2, sm: 3, md: 4 },
            py: 2,
          },
          ...(Array.isArray(contentSx) ? contentSx : [contentSx]),
        ]}
      >
        {!hideHeader ? (
          <Box
            component="section"
            sx={{
              bgcolor: "background.paper",
              border: "1px solid rgba(0,0,0,0.06)",
              borderRadius: 2,
              boxShadow: "0 2px 10px rgba(0,0,0,0.02),0 8px 24px -4px rgba(0,0,0,0.04)",
              p: { xs: 2.5, sm: 3 },
            }}
          >
            <Box
              sx={{
                alignItems: { lg: "flex-start" },
                display: "flex",
                flexDirection: { xs: "column", lg: "row" },
                gap: 2,
                justifyContent: { lg: "space-between" },
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                {breadcrumbs?.length ? (
                  <Box sx={{ alignItems: "center", color: "text.secondary", display: "flex", flexWrap: "wrap", fontWeight: "fontWeightMedium", gap: 1, typography: "caption" }}>
                    {breadcrumbs.map((item, index) => (
                      <Box key={`${item}-${index}`} sx={{ alignItems: "center", display: "flex", gap: 1 }}>
                        {index > 0 ? <Box component="span" sx={{ color: "text.disabled" }}>/</Box> : null}
                        <span>{item}</span>
                      </Box>
                    ))}
                  </Box>
                ) : null}
                <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5, mt: breadcrumbs?.length ? 1 : 0 }}>
                  {badge ? (
                    <Box
                      sx={{
                        bgcolor: "action.hover",
                        border: 1, borderColor: "divider",
                        borderRadius: "9999px",
                        color: "primary.main",
                        fontSize: "0.72rem",
                        fontWeight: 600,
                        px: 1.25,
                        py: 0.35,
                      }}
                    >
                      {badge}
                    </Box>
                  ) : null}
                  <Typography component="h1" sx={{ color: "text.primary", m: 0 }} variant="h5">
                    {title}
                  </Typography>
                </Box>
                {description ? (
                  <Typography component="p" sx={{ color: "text.secondary", maxWidth: 768, mb: 0, mt: 0.75 }} variant="body2">
                    {description}
                  </Typography>
                ) : null}
              </Box>
              {actions ? <Box sx={{ alignItems: "center", display: "flex", flexShrink: 0, flexWrap: "wrap", gap: 1.25 }}>{actions}</Box> : null}
            </Box>
            {headerContent ? <Box sx={{ borderColor: "divider", borderTop: 1, mt: 2, pt: 2 }}>{headerContent}</Box> : null}
          </Box>
        ) : null}
        {children}
      </Box>
    </Box>
  );
}

export function DashboardSectionCard({
  action,
  children,
  description,
  sx,
  title,
}: DashboardSectionCardProps) {
  return (
    <Card
      elevation={0}
      sx={[
        {
          bgcolor: "#FFFFFF",
          border: "1px solid rgba(0, 0, 0, 0.06)",
          borderRadius: "16px",
          boxShadow: "0 2px 10px rgba(0, 0, 0, 0.02), 0 10px 28px -4px rgba(0, 0, 0, 0.04)",
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2, p: { xs: 2.5, sm: 3 } }}>
        <Box sx={{ alignItems: { md: "flex-start" }, display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 1.5, justifyContent: { md: "space-between" } }}>
          <Box>
            <Typography component="h2" sx={{ color: "text.primary", m: 0 }} variant="subtitle1">{title}</Typography>
            {description ? <Typography component="p" sx={{ color: "text.secondary", mb: 0, mt: 0.5 }} variant="caption">{description}</Typography> : null}
          </Box>
          {action ? <Box sx={{ flexShrink: 0 }}>{action}</Box> : null}
        </Box>
        {children}
      </Box>
    </Card>
  );
}

type BadgeTone = "primary" | "secondary" | "success" | "warning" | "danger" | "outline";

const BADGE_TONE_TO_STATUS = {
  danger: "error",
  outline: "neutral",
  primary: "info",
  secondary: "neutral",
  success: "success",
  warning: "warning",
} as const;

export function DashboardStatusBadge({ label, tone }: { label: string; tone: BadgeTone }) {
  return <ErgStatusChip label={label} tone={BADGE_TONE_TO_STATUS[tone] ?? "neutral"} />;
}
