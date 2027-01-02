import { lazy, Suspense, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import AssignmentTurnedInRoundedIcon from "@mui/icons-material/AssignmentTurnedInRounded";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import Box from "@mui/material/Box";
import { ThemeProvider, type Theme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";

import type { NewYearPhase } from "@/components/seasonal/new-year/types";
import { NoelAuthBackdrop } from "@/components/seasonal/noel-auth-backdrop";
import { useNoelTime } from "@/components/seasonal/use-noel-time";
import { ERG_ASSETS } from "@/config/seo";
import { activeStaffPhase, softImport } from "@/domain/seasonal/new-year-season";
import { activePreview } from "@/domain/seasonal/season-preview";
import { createErgTheme } from "@/themes/erg-enterprise-theme";
import { useStaffNewYearPhase } from "@/themes/use-new-year-phase";
import { subscribeSeasonClock, useNoelPhase } from "@/themes/use-noel-phase";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import "@/themes/erg-auth-backdrop.css";

// Decoration only: the form is usable while it loads, and without it.
const NewYearLogin = lazy<ComponentType<{ phase: NewYearPhase; signIn: boolean }>>(() => {
  // The theme's scene is asked for beside the slot, not after it.
  void softImport(() => import("@/components/seasonal/new-year/pack")).then((pack) => pack.loadStaffPart("login"), () => undefined);
  return softImport(() => import("@/components/seasonal/new-year/shared/login-slot")).catch(() => ({ default: () => null }));
});

// A preview's day, else the date (the CSS only reads its day/evening ending; newYearTheme stays out of the shell).
const wallDay = () => (activeStaffPhase() ? (activePreview?.date ?? new Date().getDate()) : null);

const PANE_LINES = [
  { Icon: AssignmentTurnedInRoundedIcon, text: "Bài tập, kiểm tra và điểm số ở cùng một chỗ" },
  { Icon: SchoolRoundedIcon, text: "Tự ôn theo chủ đề, làm lại bao nhiêu lần cũng được" },
  { Icon: EmojiEventsRoundedIcon, text: "Tích XP, lên bậc và thi đua cùng lớp" },
];

/** Beside the sign-in form on a wide screen, a band above it on a phone; only outside the seasons, which bring their own art. */
function SignInPane() {
  return (
    <Box className="erg-auth-pane" component="aside">
      <Typography component="p" sx={{ typography: { xs: "h2", lg: "h1" } }}>Học mỗi ngày,<br />tiến bộ từng tuần.</Typography>
      <Box component="ul" sx={{ display: { xs: "none", lg: "grid" }, gap: 2, listStyle: "none", m: 0, mt: 4, p: 0 }}>
        {PANE_LINES.map(({ Icon, text }) => (
          <Box component="li" key={text} sx={{ alignItems: "center", display: "flex", gap: 1.5 }}>
            <Box aria-hidden sx={{ bgcolor: "rgba(255,255,255,.18)", borderRadius: `${t.radius.control}px`, display: "grid", flexShrink: 0, height: 40, placeItems: "center", width: 40 }}><Icon fontSize="small" /></Box>
            <Typography component="span" variant="body1">{text}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

/** Single backdrop for every auth screen: the ERG brand artwork (owner asked for it back on 18/11), page colour while it loads; the sign-in page has the blue pane instead (mock approved 02/01/2027). In the Tet season: the day's ground colour and never bg.jpg, even if the art fails. */
export function AuthPageBackdrop({ children, signIn = false }: { children: ReactNode; signIn?: boolean }) {
  const phase = useStaffNewYearPhase();
  const day = useSyncExternalStore(subscribeSeasonClock, wallDay);
  const time = useNoelTime();
  const noel = useNoelPhase() !== null;
  return (
    <NoelAuthBackdrop decor={phase ? <Suspense fallback={null}><NewYearLogin phase={phase} signIn={signIn} /></Suspense> : signIn && day === null && !noel ? <SignInPane /> : null} newYear={day === null ? null : day + time} noel={noel} signIn={signIn}>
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
