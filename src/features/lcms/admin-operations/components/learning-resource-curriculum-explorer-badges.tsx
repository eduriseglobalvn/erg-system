import Box from "@mui/material/Box";
import type { ContentSummary } from "@/features/lcms/admin-operations/utils/learning-resource-curriculum-view-model";
import { resourcePalette, statusLabel, toneColors } from "./learning-resource-curriculum-explorer-model";

const statusColors = {
  published: { bgcolor: "#EAF8EF", borderColor: "#A9DFC0", color: "#166534" },
  hidden: { bgcolor: "#F1F3F6", borderColor: "#D8DEE8", color: "#52606D" },
  draft: { bgcolor: "#FFF8E6", borderColor: "#F4D58D", color: "#8A5A00" },
};

export function StatusBadge({ status }: { status?: string }) {
  const normalized = status?.toLowerCase() ?? "";
  const published = normalized === "published" || normalized === "active";
  const hidden = normalized === "hidden" || normalized === "archived";
  const colors = published ? statusColors.published : hidden ? statusColors.hidden : statusColors.draft;
  return (
    <Box
      component="span"
      sx={{
        alignItems: "center",
        border: 1,
        borderRadius: 1,
        display: "inline-flex",
        fontWeight: "fontWeightBold",
        maxWidth: "100%",
        px: 1,
        py: 0.5,
        typography: "caption",
        ...colors,
      }}
    >
      <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{statusLabel(status)}</Box>
    </Box>
  );
}

export function CompactSummary({ summary }: { summary: ContentSummary }) {
  return (
    <Box
      sx={{
        alignItems: "center",
        bgcolor: "background.default",
        border: 1,
        borderColor: resourcePalette.border,
        borderRadius: 2,
        color: "text.secondary",
        display: { xs: "none", lg: "flex" },
        flexShrink: 0,
        fontWeight: "fontWeightBold",
        gap: 0.75,
        height: 36,
        px: 1.5,
        typography: "caption",
      }}
    >
      <Box component="span" sx={{ color: resourcePalette.blue }}>{summary.levels}</Box>
      <span>level</span>
      <Box component="span" sx={{ color: "text.disabled" }}>/</Box>
      <Box component="span" sx={{ color: resourcePalette.blue }}>{summary.topics}</Box>
      <span>chủ đề</span>
      <Box component="span" sx={{ color: "text.disabled" }}>/</Box>
      <Box component="span" sx={{ color: resourcePalette.red }}>{summary.exercises}</Box>
      <span>bài tập</span>
    </Box>
  );
}

export function SummaryChip({ label, tone, value }: { label: string; tone: "blue" | "red" | "neutral"; value: number }) {
  const colors = toneColors(tone);
  return (
    <Box
      component="span"
      sx={{
        alignItems: "center",
        bgcolor: colors.background,
        border: 1,
        borderColor: colors.border,
        borderRadius: 2,
        color: colors.foreground,
        display: "inline-flex",
        fontWeight: "fontWeightBold",
        gap: 0.75,
        height: 28,
        px: 1.25,
        typography: "caption",
      }}
    >
      <span>{value}</span>
      <span>{label}</span>
    </Box>
  );
}

export function MiniCount({ label, tone, value }: { label: string; tone: "blue" | "red"; value: number }) {
  const colors = toneColors(tone);
  return (
    <Box component="span" sx={{ bgcolor: colors.background, border: 1, borderColor: colors.border, borderRadius: 2, px: 1, py: 0.75 }}>
      <Box component="span" sx={{ color: colors.foreground, display: "block", fontWeight: "fontWeightBold", typography: "body2" }}>{value}</Box>
      <Box component="span" sx={{ color: "text.secondary", display: "block", fontWeight: "fontWeightBold", overflow: "hidden", textOverflow: "ellipsis", typography: "caption", whiteSpace: "nowrap" }}>{label}</Box>
    </Box>
  );
}

export function SmallBadge({ label, tone }: { label: string; tone: "blue" | "red" | "neutral" }) {
  const colors = toneColors(tone);
  return (
    <Box component="span" sx={{ bgcolor: colors.background, border: 1, borderColor: colors.border, borderRadius: 1, color: colors.foreground, fontWeight: "fontWeightBold", px: 0.75, py: 0.25, typography: "caption" }}>
      {label}
    </Box>
  );
}
