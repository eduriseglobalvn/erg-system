import Box from "@mui/material/Box";
import { useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { useNoelStaff } from "@/components/seasonal/use-noel-staff";
import { NoelScriptFont } from "@/components/seasonal/noel-script-font";
import { noel } from "@/themes/erg-seasonal-noel";
import { noelWishSx } from "@/themes/erg-seasonal-noel-sidebar";

/** A ledge of snow along the top edge of the staff sidebar card. */
export function NoelSnowLedge() {
  return (
    <Box aria-hidden component="svg" preserveAspectRatio="none" sx={{ height: 18, left: 0, pointerEvents: "none", position: "absolute", right: 0, top: 0, width: "100%", zIndex: 1 }} viewBox="0 0 264 18">
      <path d="M0 0H264V6Q252 14 238 7 226 1 212 8 198 15 184 7 170 1 154 9 140 15 124 7 110 2 96 9 82 14 66 7 52 2 38 9 24 14 12 7 6 4 0 7Z" fill={noel.ledge} />
      <path d="M0 0H264V3Q240 9 214 4 190 0 160 5 130 10 104 4 78 0 52 5 26 9 0 4Z" fill={noel.white} />
    </Box>
  );
}

/** Hand-lettered greeting on the snow hills of the staff sidebar. */
export function NoelWish() {
  const pathname = useLocation()?.pathname ?? "";
  if (!useNoelStaff(pathname)) return null;
  return (
    <>
      <NoelScriptFont />
      <Box sx={noelWishSx}>Giáng sinh an lành!</Box>
    </>
  );
}

const CAP = "M6.4 17A29.7 29.7 0 0 1 57.6 17Q55 24 51 19Q47 14 43 20Q39 26 35 19Q31 13 27 20Q23 25 19 19Q15 14 11 19Q8 21 6.4 17Z";

/** A cap of snow over a staff avatar. */
function NoelSnowCap() {
  return (
    <Box aria-hidden component="svg" sx={{ height: "140%", left: "-20%", pointerEvents: "none", position: "absolute", top: "-20%", width: "140%", zIndex: 2 }} viewBox="0 0 64 64">
      <path d={CAP} fill={noel.snowShade} transform="translate(0 1.6)" />
      <path d={CAP} fill={noel.white} />
    </Box>
  );
}

/** Burgundy ring with a cap of snow around an avatar on staff pages in the Christmas weeks; renders the avatar untouched everywhere else. */
export function NoelAvatarFrame({ children, size, snow = true }: { children: ReactNode; size: number; /** Off on a white bar, where the white cap reads as a cropped ring. */ snow?: boolean }) {
  const pathname = useLocation()?.pathname ?? "";
  if (!useNoelStaff(pathname)) return <>{children}</>;
  const ring = size * 0.15;
  return (
    <Box data-testid="noel-avatar-frame" sx={{ display: "inline-flex", flexShrink: 0, height: size, position: "relative", width: size }}>
      <Box aria-hidden sx={{ bgcolor: noel.ring, borderRadius: "50%", inset: -ring, pointerEvents: "none", position: "absolute" }} />
      <Box aria-hidden sx={{ bgcolor: noel.white, borderRadius: "50%", inset: -size * 0.05, pointerEvents: "none", position: "absolute" }} />
      <Box sx={{ display: "inline-flex", position: "relative", zIndex: 1 }}>{children}</Box>
      {snow ? <NoelSnowCap /> : null}
    </Box>
  );
}
