import { lazy, Suspense, type ComponentType, type ReactNode } from "react";
import Box from "@mui/material/Box";

import { useNoelTime } from "@/components/seasonal/use-noel-time";
import { softImport } from "@/domain/seasonal/new-year-season";
import { noelAuthSx } from "@/themes/erg-seasonal-noel-snow";

// Decoration only, so it stays out of the first download. Without it the page is the plain sky with the form, so a failed fetch costs nothing.
const none = () => ({ default: () => null });
const NoelSignInScene = lazy<ComponentType<{ time: ReturnType<typeof useNoelTime> }>>(() => softImport(() => import("@/components/seasonal/noel-sign-in-scene")).catch(none));
const wall = () => softImport(() => import("@/components/seasonal/noel-auth-wall"));
const NoelAuthWall = lazy<ComponentType<{ signIn: boolean }>>(() => wall().then((m) => ({ default: m.NoelAuthWall }), none));
const NoelAuthHello = lazy<ComponentType<{ color: string }>>(() => wall().then((m) => ({ default: m.NoelAuthHello }), none));

/**
 * The wall of every auth screen: at Christmas (`noel`) the winter one, where the sign-in page alone gets the station and its train;
 * otherwise the plain one with `decor`. One tree for both, so a season starting on an open page does not remount the form.
 */
export function NoelAuthBackdrop({ children, decor, newYear, noel, signIn }: { children: ReactNode; decor: ReactNode; newYear: string | null; noel: boolean; signIn: boolean }) {
  const time = useNoelTime();
  const look = signIn ? time : "day";
  return (
    <Box component="main" className={noel ? undefined : "erg-auth-backdrop"} data-new-year={noel ? undefined : newYear} data-sign-in={signIn && !noel && newYear === null ? "" : undefined} sx={noel ? { bgcolor: noelAuthSx.sky[look], display: "grid", minHeight: "100svh", overflow: "hidden", position: "relative" } : undefined}>
      {noel ? (
        <>
          <Suspense fallback={null}><NoelAuthWall signIn={signIn} /></Suspense>
          {signIn ? <Suspense fallback={null}><NoelSignInScene time={time} /></Suspense> : null}
        </>
      ) : decor}
      {/* The bottom room on narrower screens is where the sign-in train waits, so it never covers the form. */}
      <Box sx={noel ? { alignContent: "center", display: "grid", gap: signIn ? { xs: 1, md: 2 } : 3, gridTemplateColumns: "minmax(0, 1fr)", position: "relative", px: 2, pt: 3, pb: signIn ? { xs: "64px", md: "96px", lg: 3 } : 3 } : { display: "contents" }}>
        {noel ? (
          <Suspense fallback={<Box aria-hidden sx={noelAuthSx.helloRoom} />}>
            <NoelAuthHello color={noelAuthSx.hello[look]} />
          </Suspense>
        ) : null}
        {children}
      </Box>
    </Box>
  );
}
