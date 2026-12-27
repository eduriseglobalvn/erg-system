import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import type { GameType } from "@/features/games/game-types";
import { GAMES } from "@/features/games/teacher/game-catalog";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export const pill = `${t.radius.chip}px`;

type GameSheetProps = {
  game: GameType;
  title: string;
  subtitle: string;
  /** Widest the sheet gets, in px. */
  width?: number;
  backLabel: string;
  onBack: () => void;
  /** Stays in view at the bottom: a long sheet must not push the main button off the screen. */
  footer: ReactNode;
  children: ReactNode;
};

/** Steps 2 and 3 of a new room: a white sheet under the game's logo, on the game's own scenery. */
export function GameSheet({ game, title, subtitle, width = 1080, backLabel, onBack, footer, children }: GameSheetProps) {
  const { name, logo, stage, scene } = GAMES[game];
  return (
    <Box sx={{ position: "relative", minHeight: "100dvh", boxSizing: "border-box", display: "flex", flexDirection: "column", justifyContent: { md: "center" }, px: 2, pt: { xs: 9, md: 3 }, pb: 3, color: "text.primary" }}>
      {/* A fixed layer: background-attachment does not work on iOS. Blurred behind a logo that is a scene itself, or the two run together. */}
      <Box aria-hidden sx={{ position: "fixed", inset: scene ? -24 : 0, background: stage, filter: scene ? "blur(10px)" : "none" }} />
      <ErgButton variant="outlined" size="small" leadingIcon={<ArrowBackIcon />} onClick={onBack} sx={{ position: "absolute", top: { xs: 16, md: 24 }, left: { xs: 16, md: 24 }, zIndex: 2, bgcolor: "background.paper", "&:hover": { bgcolor: "background.default" } }}>{backLabel}</ErgButton>
      <Box component="img" src={logo} alt={name} sx={{ position: "relative", zIndex: 1, display: "block", height: { xs: 120, md: 176 }, maxWidth: "80%", objectFit: "contain", flexShrink: 0, mx: "auto", mb: { xs: -2.5, md: -4 }, ...(scene && { boxSizing: "border-box", border: 4, borderColor: "common.white", borderRadius: `${t.radius.card}px`, boxShadow: t.shadow.float }) }} />
      <Box sx={{ position: "relative", width: "100%", boxSizing: "border-box", maxWidth: width, mx: "auto", bgcolor: "background.paper", borderRadius: `${t.radius.shell}px`, pt: { xs: 5, md: 6.5 }, px: { xs: 2, md: 4 } }}>
        <Typography component="h1" sx={{ ...t.type.pageTitle, textAlign: "center" }}>{title}</Typography>
        <Typography variant="body2" sx={{ mt: 0.5, mb: 3, textAlign: "center", color: "text.secondary" }}>{subtitle}</Typography>
        {children}
        <Box sx={{ position: "sticky", bottom: 0, zIndex: 1, mt: 2, pt: 2, pb: 3, display: "flex", flexDirection: "column", alignItems: "center", gap: 1.5, bgcolor: "background.paper" }}>{footer}</Box>
      </Box>
    </Box>
  );
}

/** The sheet's one main button, in the game's colour. */
export function GameSheetButton({ game, children, disabled, loading, onClick }: { game: GameType; children: string; disabled: boolean; loading?: boolean; onClick: () => void }) {
  const { accent } = GAMES[game];
  return <ErgButton variant="contained" size="large" disabled={disabled} loading={loading} onClick={onClick} sx={{ minWidth: 240, minHeight: 52, borderRadius: pill, bgcolor: accent, "&:hover": { bgcolor: accent, filter: "brightness(0.88)" } }}>{children}</ErgButton>;
}
