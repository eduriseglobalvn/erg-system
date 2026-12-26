import { lazy, Suspense, type ReactNode } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { NoelLoginScene } from "@/components/seasonal/noel-login-scene";
import { NoelScriptFont } from "@/components/seasonal/noel-script-font";
import { useNoelTime } from "@/components/seasonal/use-noel-time";
import { noelAuthSx } from "@/themes/erg-seasonal-noel-snow";
import { noelTitleSx } from "@/themes/erg-seasonal-noel-title";

// Decoration only, so it stays out of the first download; the page colour holds until it arrives.
const NoelSignInScene = lazy(() => import("@/components/seasonal/noel-sign-in-scene"));

/**
 * The wall of every auth screen: at Christmas (`noel`) the winter one, where the sign-in page alone gets the station and its train;
 * otherwise the plain one with `decor`. One tree for both, so a season starting on an open page does not remount the form.
 */
export function NoelAuthBackdrop({ children, decor, newYear, noel, signIn }: { children: ReactNode; decor: ReactNode; newYear: string | null; noel: boolean; signIn: boolean }) {
  const time = useNoelTime();
  const look = signIn ? time : "day";
  return (
    <Box component="main" className={noel ? undefined : "erg-auth-backdrop"} data-new-year={noel ? undefined : newYear} sx={noel ? { bgcolor: noelAuthSx.sky[look], display: "grid", minHeight: "100svh", overflow: "hidden", position: "relative" } : undefined}>
      {noel ? (
        <>
          <NoelScriptFont />
          {signIn ? <Suspense fallback={null}><NoelSignInScene time={time} /></Suspense> : <NoelLoginScene />}
        </>
      ) : decor}
      {/* The bottom room on narrower screens is where the sign-in train waits, so it never covers the form. */}
      <Box sx={noel ? { alignContent: "center", display: "grid", gap: signIn ? { xs: 1, md: 2 } : 3, gridTemplateColumns: "minmax(0, 1fr)", position: "relative", px: 2, pt: 3, pb: signIn ? { xs: "64px", md: "96px", lg: 3 } : 3 } : { display: "contents" }}>
        {noel ? (
          <Typography component="p" sx={{ ...noelTitleSx, color: noelAuthSx.hello[look], textAlign: "center" }}>
            Giáng sinh an lành!
          </Typography>
        ) : null}
        {children}
      </Box>
    </Box>
  );
}
