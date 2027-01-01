import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgErrorState, ErgLoadingSkeleton } from "@/components/erg-mui/erg-feedback";
import { initialsOf } from "@/features/iam/lib/access-text";
import type { RoleKind } from "@/features/iam/types/iam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

type ChipTone = "neutral" | "info" | "warning" | "error" | "success" | "outline";

export function AccessChip({ children, tone = "neutral" }: { children: ReactNode; tone?: ChipTone }) {
  const tint = tone === "outline" ? { bg: t.color.surface, color: t.color.textSecondary } : t.statusTint[tone];
  return (
    <Box
      component="span"
      sx={{
        alignItems: "center", bgcolor: tint.bg, border: "1px solid", borderColor: tone === "outline" ? t.color.border : "transparent", borderRadius: `${t.radius.chip}px`,
        color: tint.color, display: "inline-flex", maxWidth: "100%", minHeight: 24, px: 1.25, py: "2px", ...t.type.label,
      }}
    >
      {children}
    </Box>
  );
}

const KIND_TONE: Record<RoleKind, ChipTone> = { BUILT_IN: "info", CUSTOM: "neutral", LOCKED: "error" };

export const RoleChip = ({ kind, label }: { kind: RoleKind; label: string }) => <AccessChip tone={KIND_TONE[kind]}>{label}</AccessChip>;

export const ChipRow = ({ children }: { children: ReactNode }) => <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>{children}</Box>;

export function AccessAvatar({ name, size = 34, square = false }: { name: string; size?: number; square?: boolean }) {
  return (
    <Box
      aria-hidden
      sx={{
        alignItems: "center", bgcolor: square ? t.color.divider : t.color.primarySofter, borderRadius: square ? `${t.radius.control}px` : "50%",
        color: square ? t.color.textSecondary : t.color.primaryHover, display: "flex", flexShrink: 0, height: size, justifyContent: "center", width: size, ...t.type.smallStrong,
      }}
    >
      {initialsOf(name)}
    </Box>
  );
}

/** Card with a grey title strip: 1px border, no shadow. */
export function AccessCard({ children, note, sx, title }: { children: ReactNode; note?: ReactNode; sx?: object; title: ReactNode }) {
  return (
    <Box component="section" sx={{ bgcolor: "background.paper", border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.card}px`, minWidth: 0, overflow: "hidden", ...sx }}>
      <CardStrip note={note} title={title} />
      {children}
    </Box>
  );
}

export function CardStrip({ note, title }: { note?: ReactNode; title: ReactNode }) {
  return (
    <Box sx={{ alignItems: "center", bgcolor: t.color.surfaceMuted, borderBottom: `1px solid ${t.color.border}`, display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "space-between", px: 2, py: 1.5 }}>
      <Typography component="h3" variant="subtitle2">{title}</Typography>
      {note ? <Typography sx={{ color: "text.secondary", ...t.type.note }}>{note}</Typography> : null}
    </Box>
  );
}

/** Plain white box used by the side columns. */
export function AccessPanel({ children, note, title }: { children: ReactNode; note?: ReactNode; title: ReactNode }) {
  return (
    <Box component="section" sx={{ bgcolor: "background.paper", border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.card}px`, px: 2, py: 1.75 }}>
      <Typography component="h3" variant="subtitle2">{title}</Typography>
      {note ? <Typography sx={{ color: "text.secondary", mb: 1, ...t.type.note }}>{note}</Typography> : null}
      {children}
    </Box>
  );
}

export function NoteBox({ children, tone = "warning" }: { children: ReactNode; tone?: "warning" | "success" | "error" | "neutral" }) {
  const tint = t.statusTint[tone];
  return <Box role={tone === "error" ? "alert" : undefined} sx={{ bgcolor: tint.bg, borderRadius: `${t.radius.control}px`, color: tint.color, px: 1.75, py: 1.25, ...t.type.small }}>{children}</Box>;
}

export const SectionTitle = ({ children }: { children: ReactNode }) => (
  <Typography component="h3" sx={{ color: "text.secondary", letterSpacing: "0.04em", mb: 1, mt: 2.5, textTransform: "uppercase", ...t.type.smallStrong }}>{children}</Typography>
);

export const Meta = ({ children }: { children: ReactNode }) => <Typography component="div" sx={{ color: "text.secondary", ...t.type.note }}>{children}</Typography>;

/** One row of the left column (roles, screens). */
export function PickRow({ active, hint, label, onClick }: { active: boolean; hint?: string; label: string; onClick: () => void }) {
  return (
    <ButtonBase
      aria-current={active || undefined}
      onClick={onClick}
      sx={{
        alignItems: "center", bgcolor: active ? t.color.primarySofter : "transparent", borderRadius: `${t.radius.control}px`, color: active ? t.color.primaryHover : "text.primary",
        display: "flex", gap: 1, justifyContent: "space-between", px: 1.5, py: 1.25, textAlign: "left", width: "100%", "&:hover": { bgcolor: active ? t.color.primarySofter : "action.hover" },
      }}
    >
      <Typography component="span" sx={{ fontWeight: active ? "fontWeightBold" : "fontWeightRegular", minWidth: 0 }} variant="body2">{label}</Typography>
      {hint ? <Box component="span" sx={{ color: "text.secondary", flexShrink: 0, ...t.type.note }}>{hint}</Box> : null}
    </ButtonBase>
  );
}

type QueryLike = { isError: boolean; isPending: boolean; refetch: () => unknown };

/** Skeleton, or a retry box, for a query that has no data yet. */
export function QueryState({ query, rows = 8, title }: { query: QueryLike; rows?: number; title: string }) {
  if (query.isPending) return <ErgLoadingSkeleton rows={rows} />;
  return query.isError ? (
    <ErgErrorState action={<ErgButton onClick={() => void query.refetch()} variant="outlined">Thử lại</ErgButton>} description="Máy chủ chưa trả lời được. Dữ liệu chưa bị thay đổi." title={title} />
  ) : null;
}
