import type { ReactNode } from "react";
import Box, { type BoxProps } from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

// Shared pieces of the redesigned staff screens: card, card head, number cards, person avatar, percent ring.

export const ergCardSx = { bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, minWidth: 0 } as const;

export type ErgTintTone = keyof typeof t.statusTint;

/** Card with an optional title line; `flush` leaves the padding to the rows inside. */
export function ErgCard({ action, children, flush = false, hint, sx, title, ...props }: Omit<BoxProps, "title"> & { action?: ReactNode; flush?: boolean; hint?: ReactNode; title?: ReactNode }) {
  return (
    <Box component="section" sx={[ergCardSx, { overflow: "hidden", p: flush ? 0 : { xs: 2, md: 2.5 } }, ...(Array.isArray(sx) ? sx : [sx])]} {...props}>
      {title ? (
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "space-between", ...(flush ? { px: { xs: 2, md: 2.5 }, py: 1.75 } : { mb: 1.75 }) }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography component="h2" variant="h5">{title}</Typography>
            {hint ? <Typography color="text.secondary" component="p" sx={t.type.small}>{hint}</Typography> : null}
          </Box>
          {action}
        </Box>
      ) : null}
      {children}
    </Box>
  );
}

/** Row of a flush card: a hairline above, 44px at least when it can be pressed. */
export const ergCardRowSx = { alignItems: "center", borderTop: `1px solid ${t.color.divider}`, display: "flex", gap: 1.5, px: { xs: 2, md: 2.5 }, py: 1.5 } as const;

export function ErgIconTile({ children, size = 40, tone = "info" }: { children: ReactNode; size?: number; tone?: ErgTintTone }) {
  const tint = t.statusTint[tone];
  return (
    <Box aria-hidden sx={{ bgcolor: tint.bg, borderRadius: `${t.radius.control}px`, color: tint.color, display: "grid", flexShrink: 0, height: size, placeItems: "center", width: size, "& svg": { fontSize: t.size.iconMd } }}>
      {children}
    </Box>
  );
}

const PERSON_TONES = [t.schedule.tones.blue, t.schedule.tones.purple, t.schedule.tones.orange, t.schedule.tones.green, t.schedule.tones.pink, t.schedule.tones.teal];

/** "Trần Gia Bảo" → "GB": the last two words, as Vietnamese names read. */
export function personInitials(name: string) {
  return name.trim().split(/\s+/).slice(-2).map((part) => part[0]?.toUpperCase() ?? "").join("");
}

/** Initials on a tint picked from the name, so one person keeps one colour on every screen. */
export function ErgPersonAvatar({ name, online = false, size = 36 }: { name: string; online?: boolean; size?: number }) {
  const tone = PERSON_TONES[[...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % PERSON_TONES.length];
  return (
    <Box aria-hidden sx={{ bgcolor: tone.background, borderRadius: "50%", color: tone.text, display: "grid", flexShrink: 0, height: size, placeItems: "center", position: "relative", typography: size < 48 ? "caption" : "subtitle1", fontWeight: "fontWeightBold", width: size }}>
      {personInitials(name)}
      {online ? <Box sx={{ bgcolor: t.statusTint.success.dot, border: "2px solid", borderColor: "background.paper", borderRadius: "50%", bottom: 0, height: 11, position: "absolute", right: 0, width: 11 }} /> : null}
    </Box>
  );
}

/** Share as an SVG arc (Safari 15 safe); `children` sits in the middle. */
export function ErgRing({ children, color = t.color.primary, label, percent, size = 44, stroke = 5 }: { children?: ReactNode; color?: string; label?: string; percent: number; size?: number; stroke?: number }) {
  const value = Math.max(0, Math.min(100, percent));
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  return (
    <Box aria-hidden={label ? undefined : true} aria-label={label} role={label ? "img" : undefined} sx={{ display: "grid", flexShrink: 0, height: size, placeItems: "center", position: "relative", textAlign: "center", width: size }}>
      <Box component="svg" height={size} sx={{ inset: 0, position: "absolute", transform: "rotate(-90deg)" }} viewBox={`0 0 ${size} ${size}`} width={size}>
        <circle cx={size / 2} cy={size / 2} fill="none" r={radius} strokeWidth={stroke} style={{ stroke: t.color.divider }} />
        {value ? <circle cx={size / 2} cy={size / 2} fill="none" r={radius} strokeDasharray={`${(length * value) / 100} ${length}`} strokeLinecap="round" strokeWidth={stroke} style={{ stroke: color }} /> : null}
      </Box>
      <Box sx={{ position: "relative" }}>{children}</Box>
    </Box>
  );
}

export function ErgBar({ color = t.color.primary, percent, height = 6 }: { color?: string; percent: number; height?: number }) {
  return (
    <Box aria-hidden sx={{ bgcolor: t.color.divider, borderRadius: `${t.radius.chip}px`, height, overflow: "hidden" }}>
      <Box sx={{ bgcolor: color, borderRadius: "inherit", height: "100%", width: `${Math.max(0, Math.min(100, percent))}%` }} />
    </Box>
  );
}

export type ErgStatCard = { hint?: ReactNode; label: string; onClick?: () => void; tone?: "danger"; value: ReactNode };

/** Row of separate number cards, two per line on a phone; null shows "—". */
export function ErgStatCards({ items }: { items: ErgStatCard[] }) {
  return (
    <Box sx={{ display: "grid", gap: { xs: 1.25, md: 2 }, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: `repeat(${items.length}, minmax(0, 1fr))` } }}>
      {items.map((item) => {
        const body = (
          <>
            <Typography color="text.secondary" component="span" sx={{ ...t.type.small, display: "block" }}>{item.label}</Typography>
            <Typography component="span" sx={{ ...t.type.stat, color: item.tone === "danger" && item.value ? "error.main" : "text.primary", display: "block", fontVariantNumeric: "tabular-nums", mt: 0.25 }}>{item.value ?? "—"}</Typography>
            {item.hint ? <Typography color="text.secondary" component="span" sx={{ display: "block", mt: 0.25 }} variant="caption">{item.hint}</Typography> : null}
          </>
        );
        const sx = { ...ergCardSx, display: "block", px: { xs: 1.75, md: 2.25 }, py: { xs: 1.5, md: 2 }, textAlign: "left" } as const;
        return item.onClick ? (
          <ButtonBase key={item.label} onClick={item.onClick} sx={{ ...sx, "&:hover": { bgcolor: "action.hover" } }}>{body}</ButtonBase>
        ) : <Box key={item.label} sx={sx}>{body}</Box>;
      })}
    </Box>
  );
}
