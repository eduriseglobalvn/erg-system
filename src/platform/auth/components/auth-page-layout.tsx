import { lazy, Suspense, type ReactNode } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { NoelLoginScene } from "@/components/seasonal/noel-login-scene";
import { useNoelTime } from "@/components/seasonal/use-noel-time";
import { ERG_ASSETS } from "@/config/seo";
import { activeNoelPhase } from "@/domain/seasonal/noel-season";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { noel } from "@/themes/erg-seasonal-noel";
import { noelAuthSx } from "@/themes/erg-seasonal-noel-snow";
import { noelTitleSx } from "@/themes/erg-seasonal-noel-title";

// Decoration only, so it stays out of the first download; the page colour holds until it arrives.
const NoelSignInScene = lazy(() => import("@/components/seasonal/noel-sign-in-scene"));

/** Single backdrop for every auth screen: the ERG brand artwork (owner asked for it back on 18/11), page colour while it loads. */
export function AuthPageBackdrop({ children, signIn = false }: { children: ReactNode; signIn?: boolean }) {
  const time = useNoelTime();
  if (activeNoelPhase()) {
    const look = signIn ? time : "day";
    return (
      <Box component="main" sx={{ bgcolor: noelAuthSx.sky[look], display: "grid", minHeight: "100svh", overflow: "hidden", position: "relative" }}>
        <link href={noel.scriptHref} precedence="default" rel="stylesheet" />
        {signIn ? <Suspense fallback={null}><NoelSignInScene time={time} /></Suspense> : <NoelLoginScene />}
        {/* The bottom room on narrower screens is where the sign-in train waits, so it never covers the form. */}
        <Box sx={{ alignContent: "center", display: "grid", gap: signIn ? { xs: 1, md: 2 } : 3, gridTemplateColumns: "minmax(0, 1fr)", position: "relative", px: 2, pt: 3, pb: signIn ? { xs: "64px", md: "96px", lg: 3 } : 3 }}>
          <Typography component="p" sx={{ ...noelTitleSx, color: noelAuthSx.hello[look], textAlign: "center" }}>
            Giáng sinh an lành!
          </Typography>
          {children}
        </Box>
      </Box>
    );
  }
  return (
    <Box
      component="main"
      sx={{
        backgroundColor: t.color.surfaceSubtle,
        backgroundImage: "url('https://media.erg.edu.vn/logo/bg.jpg')",
        backgroundPosition: "center",
        backgroundSize: "cover",
        display: "grid",
        minHeight: "100svh",
        overflowX: "hidden",
        px: 2,
        py: 3,
      }}
    >
      {children}
    </Box>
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
