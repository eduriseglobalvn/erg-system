import { lazy, Suspense, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import Box from "@mui/material/Box";
import { ThemeProvider, type Theme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";

import type { NewYearPhase } from "@/components/seasonal/new-year/types";
import { NoelAuthBackdrop } from "@/components/seasonal/noel-auth-backdrop";
import { useNoelTime } from "@/components/seasonal/use-noel-time";
import { ERG_ASSETS } from "@/config/seo";
import { activeNewYearPhase, softImport } from "@/domain/seasonal/new-year-season";
import { activePreview } from "@/domain/seasonal/season-preview";
import { createErgTheme } from "@/themes/erg-enterprise-theme";
import { useNewYearPhase } from "@/themes/use-new-year-phase";
import { subscribeSeasonClock, useNoelPhase } from "@/themes/use-noel-phase";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import "@/themes/erg-auth-backdrop.css";

// Decoration only: the form is usable while it loads, and without it.
const NewYearLogin = lazy<ComponentType<{ phase: NewYearPhase; signIn: boolean }>>(() => {
  // The theme's scene is asked for beside the slot, not after it.
  void softImport(() => import("@/components/seasonal/new-year/pack")).then((pack) => pack.loadPart("login"), () => undefined);
  return softImport(() => import("@/components/seasonal/new-year/shared/login-slot")).catch(() => ({ default: () => null }));
});

// A preview's day, else the date: 2 and 3 are their own themes, every other day the boats (newYearTheme stays out of the shell).
const wallDay = () => activeNewYearPhase() && (activePreview?.date ?? new Date().getDate());

/** Single backdrop for every auth screen: the ERG brand artwork (owner asked for it back on 18/11), page colour while it loads. In the Tet season: the day's ground colour and never bg.jpg, even if the art fails. */
export function AuthPageBackdrop({ children, signIn = false }: { children: ReactNode; signIn?: boolean }) {
  const phase = useNewYearPhase();
  const day = useSyncExternalStore(subscribeSeasonClock, wallDay);
  const time = useNoelTime();
  const noel = useNoelPhase() !== null;
  return (
    <NoelAuthBackdrop decor={phase ? <Suspense fallback={null}><NewYearLogin phase={phase} signIn={signIn} /></Suspense> : null} newYear={day ? day + time : null} noel={noel} signIn={signIn}>
      {/* Always here, so the form is not remounted when the season starts or ends on an open screen. */}
      <ThemeProvider theme={(outer: Theme) => (phase ? createErgTheme("new-year") : outer)}>{children}</ThemeProvider>
    </NoelAuthBackdrop>
  );
}

/** Login card: 1px border only, no shadow (card rule in CLAUDE.md). */
export function AuthCard({ children }: { children: ReactNode }) {
  return (
    <Box
      component="section"
      sx={{
        alignSelf: "center",
        bgcolor: "background.paper",
        border: 1,
        borderColor: t.color.border,
        borderRadius: `${t.radius.shell}px`,
        justifySelf: "center",
        maxWidth: 420,
        p: { xs: 3, sm: 4 },
        position: "relative",
        width: "100%",
      }}
    >
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, mb: 3 }}>
        <Box alt="" component="img" src={ERG_ASSETS.logo} sx={{ height: 40, objectFit: "contain", width: 40 }} />
        <Box>
          <Typography component="p" variant="subtitle2">ERG EduRise Global</Typography>
          <Typography color="text.secondary" component="p" variant="caption">Hệ thống học tập và giảng dạy</Typography>
        </Box>
      </Box>
      {children}
    </Box>
  );
}
