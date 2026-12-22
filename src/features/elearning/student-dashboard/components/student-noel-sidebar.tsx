import type { ReactNode } from "react";
import Box from "@mui/material/Box";

import { ErgTierFrame } from "@/components/erg-mui/erg-tier";
import { NoelSnowCap } from "@/components/seasonal/noel-decor";
import { useNoelTime } from "@/components/seasonal/use-noel-time";
import { activeNoelPhase, type NoelTime } from "@/domain/seasonal/noel-season";
import type { TierKey } from "@/domain/student-tier/tiers";
import { useActiveErgScheme } from "@/themes/student-theme-store";
import { noelArtSx } from "@/themes/erg-seasonal-noel-art";
import { noelStudentSx as s } from "@/themes/erg-seasonal-noel-student";

const ART = "/seasonal/noel/";

/** The time of day of the seasonal sidebar, or null when it keeps its own colours (off season or another scheme). */
export function useNoelSidebar(): NoelTime | null {
  const time = useNoelTime();
  const scheme = useActiveErgScheme();
  return activeNoelPhase() && scheme === "noel" ? time : null;
}

/** Cottage by day, moon and stars in the evening. */
export function NoelSidebarHead({ time }: { time: NoelTime }) {
  const day = time === "day";
  return (
    <Box aria-hidden sx={day ? s.head : s.sky}>
      <Box alt="" component="img" src={`${ART}side-${day ? "day-head" : "night-sky"}.svg`} sx={s.cover} />
      {day ? [0, 1, 2].map((i) => <Box key={`smoke${i}`} sx={s.smoke(i)} />) : null}
      {Array.from({ length: 8 }, (_, i) => <Box key={i} sx={noelArtSx.flake(i, day ? 84 : 34)} />)}
    </Box>
  );
}

/** Day: lamp posts under the account row. Evening: hills above it. Short windows get a low snow edge instead. */
export function NoelSidebarGround({ time }: { time: NoelTime }) {
  const day = time === "day";
  return (
    <>
      <Box alt="" aria-hidden component="img" src={`${ART}side-${day ? "day-foot" : "night-hills"}.svg`} sx={day ? s.dayFoot : s.hills} />
      <Box alt="" aria-hidden component="img" src={`${ART}side-edge-${day ? "day" : "night"}.svg`} sx={s.edge(time)} />
    </>
  );
}

/** A rank frame stays whole and only gets snow; without a rank it is a headlamp by day and a snow ring at night. */
export function NoelStudentAvatar({ children, tier, time }: { children: ReactNode; tier: TierKey | null; time: NoelTime }) {
  if (tier) {
    return (
      <Box sx={{ flexShrink: 0, position: "relative" }}>
        <ErgTierFrame size={36} tier={tier}>{children}</ErgTierFrame>
        {/* Small and tipped to one side, so the rank frame stays readable under it. */}
        <Box sx={s.tierCap}><NoelSnowCap /></Box>
      </Box>
    );
  }
  const lamp = time === "day";
  return (
    <Box sx={s.avatar(lamp)}>
      <img alt="" src={`${ART}avatar-${lamp ? "lamp" : "snow"}.svg`} />
      {children}
    </Box>
  );
}
