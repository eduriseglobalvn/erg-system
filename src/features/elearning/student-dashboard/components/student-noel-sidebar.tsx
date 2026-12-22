import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgTierCrest } from "@/components/erg-mui/erg-tier-crest";
import { NoelSnowCap } from "@/components/seasonal/noel-decor";
import { useNoelTime } from "@/components/seasonal/use-noel-time";
import type { NoelTime } from "@/domain/seasonal/noel-season";
import { useActiveErgScheme } from "@/themes/student-theme-store";
import { NOEL_ART } from "@/themes/erg-seasonal-noel";
import { noelArtSx } from "@/themes/erg-seasonal-noel-art";
import { noelStudentSx as s } from "@/themes/erg-seasonal-noel-student";
import type { CrestKey } from "@/themes/erg-tier-crest-tokens";
import { useNoelPhase } from "@/themes/use-noel-phase";

/** The time of day of the seasonal sidebar, or null when it keeps its own colours (off season or another scheme). */
export function useNoelSidebar(): NoelTime | null {
  const time = useNoelTime();
  const scheme = useActiveErgScheme();
  const phase = useNoelPhase();
  return phase && scheme === "noel" ? time : null;
}

/** Cottage by day, moon and stars in the evening. */
export function NoelSidebarHead({ time }: { time: NoelTime }) {
  const day = time === "day";
  return (
    <Box aria-hidden sx={day ? s.head : s.sky}>
      <Box alt="" component="img" src={`${NOEL_ART}side-${day ? "day-head" : "night-sky"}.svg`} sx={s.cover} />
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
      <Box alt="" aria-hidden component="img" src={`${NOEL_ART}side-${day ? "day-foot" : "night-hills"}.svg`} sx={day ? s.dayFoot : s.hills} />
      <Box alt="" aria-hidden component="img" src={`${NOEL_ART}side-edge-${day ? "day" : "night"}.svg`} sx={s.edge(time)} />
    </>
  );
}

/** The rank frame and its banner stay whole and only gets snow; without a rank it is a headlamp by day and a snow ring at night. */
export function NoelStudentAvatar({ children, division, tier, time }: { children: ReactNode; division?: number | null; tier: CrestKey | null; time: NoelTime }) {
  if (tier) {
    return (
      <Box sx={{ flexShrink: 0, position: "relative" }}>
        <ErgTierCrest division={division} tier={tier}>{children}</ErgTierCrest>
        {/* Small and tipped to one side, so the rank frame stays readable under it. */}
        <Box sx={s.tierCap}><NoelSnowCap /></Box>
      </Box>
    );
  }
  const lamp = time === "day";
  return (
    <Box sx={s.avatar(lamp)}>
      <img alt="" src={`${NOEL_ART}avatar-${lamp ? "lamp" : "snow"}.svg`} />
      {children}
    </Box>
  );
}

/** The seasonal top of the sidebar: a nameplate unless the workspace switcher is one, then the student's card. */
export function NoelSidebarAccount({ avatar, brandText, division, name, notificationSlot, onProfile, profileLabel, rankLine, streak, tier, time }: {
  avatar: ReactNode;
  brandText: ReactNode;
  division?: number | null;
  name: string;
  notificationSlot?: ReactNode;
  onProfile: () => void;
  profileLabel: string;
  rankLine: ReactNode;
  streak: ReactNode;
  tier: CrestKey | null;
  time: NoelTime;
}) {
  return (
    <>
      {brandText ? (
        <Box sx={{ alignItems: "center", display: "flex", gap: 0.5, pb: 0.75, pt: 0.25, px: 0.25 }}>
          <Box sx={s.brand(time)}>{brandText}</Box>
          {notificationSlot}
        </Box>
      ) : null}
      <Box data-design="sidebar-account" sx={s.account(time)}>
        <ButtonBase aria-label={profileLabel} data-design="sidebar-profile" onClick={onProfile} sx={s.profile}>
          <Box sx={{ alignItems: "center", display: "flex", gap: 1 }}>
            <NoelStudentAvatar division={division} tier={tier} time={time}>{avatar}</NoelStudentAvatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={s.name} variant="subtitle2">{name}</Typography>
              {rankLine}
            </Box>
          </Box>
        </ButtonBase>
        {/* Beside the crest the name needs the whole width, so the bell only sits here when there is no nameplate row. */}
        {brandText ? null : notificationSlot}
        {streak ? <Box sx={{ display: "flex", gridColumn: "1 / -1" }}>{streak}</Box> : null}
      </Box>
    </>
  );
}
