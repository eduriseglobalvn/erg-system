import { useId, useMemo, type ReactNode } from "react";
import Box from "@mui/material/Box";

import { TIER_NAMES, type TierKey } from "@/domain/student-tier/tiers";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { RANK_EMBLEM_ID_MARKER, rankEmblemMarkup, type RankEmblemTier } from "@/themes/erg-rank-emblem-art";

const tk = ergEnterpriseTokens;

/**
 * Avatar ring for a tier. Drawn with padding + gradient + box-shadow (no `outline`),
 * so it stays round on Safari 15 (spec 3.1). `size` is the inner avatar in px.
 */
export function ErgTierFrame({ tier, size, children }: { tier: TierKey | null; size: number; children: ReactNode }) {
  if (!tier) return <>{children}</>;
  return (
    <Box
      component="span"
      sx={{
        background: tk.tier[tier].frame,
        borderRadius: "50%",
        boxShadow: tk.tier[tier].glow,
        display: "inline-grid",
        flexShrink: 0,
        height: size + 6,
        p: "3px",
        placeItems: "center",
        position: "relative",
        width: size + 6,
        "& > *": { border: `2px solid ${tk.color.surface}`, height: size, width: size, boxSizing: "border-box" },
      }}
    >
      {children}
    </Box>
  );
}

/** Rank emblem (Rank v2 art): a shield per tier, "td" = Thách đấu. Height is 1.1x the width (viewBox 120x132). */
export function ErgRankEmblem({ tier, size, label }: { tier: RankEmblemTier; size: number; label?: string }) {
  // Gradient ids must be unique per instance; useId can hold characters url(#...) does not accept.
  const uid = `re${useId().replace(/[^\w-]/g, "")}-`;
  const markup = useMemo(() => rankEmblemMarkup(tier).split(RANK_EMBLEM_ID_MARKER).join(uid), [tier, uid]);
  return (
    <Box
      aria-label={label ?? (tier === "td" ? "Thách đấu" : TIER_NAMES[tier])}
      component="svg"
      dangerouslySetInnerHTML={{ __html: markup }}
      role="img"
      sx={{ display: "inline-block", filter: "drop-shadow(0 2px 3px rgba(16,24,40,.18))", flexShrink: 0, height: Math.round(size * 1.1), overflow: "visible", width: size }}
      viewBox="0 0 120 132"
    />
  );
}

export function ErgTierChip({ tier, children }: { tier: TierKey; children: ReactNode }) {
  return (
    <Box
      component="span"
      sx={{
        alignItems: "center",
        background: tk.tier[tier].chip,
        borderRadius: `${tk.radius.chip}px`,
        color: tk.tier[tier].ink,
        display: "inline-flex",
        fontSize: "0.6875rem",
        fontWeight: "bold",
        height: 22,
        px: "8px",
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </Box>
  );
}
