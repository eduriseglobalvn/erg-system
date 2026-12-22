import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgTierCrest } from "@/components/erg-mui/erg-tier-crest";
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

/** The same cottage by day and under the moon and stars in the evening. */
export function NoelSidebarHead({ time }: { time: NoelTime }) {
  return (
    <Box aria-hidden sx={s.head(time)}>
      <Box alt="" component="img" src={`${NOEL_ART}side-${time === "day" ? "day" : "night"}-head.svg`} sx={s.cover} />
      {[0, 1, 2].map((i) => <Box key={`smoke${i}`} sx={s.smoke(i)} />)}
      {Array.from({ length: 8 }, (_, i) => <Box key={i} sx={noelArtSx.flake(i, 84)} />)}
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

/** The rank frame and its banner stay whole, with nothing drawn over them; without a rank it is a headlamp by day and a snow ring at night. */
export function NoelStudentAvatar({ children, division, tier, time }: { children: ReactNode; division?: number | null; tier: CrestKey | null; time: NoelTime }) {
  if (tier) return <ErgTierCrest division={division} tier={tier}>{children}</ErgTierCrest>;
  const lamp = time === "day";
  return (
    <Box sx={s.avatar(lamp)}>
      <img alt="" src={`${NOEL_ART}avatar-${lamp ? "lamp" : "snow"}.svg`} />
      {children}
    </Box>
  );
}

/** The seasonal student card: crest, then streak and bell on one row above the name, which keeps the full width. */
export function NoelSidebarAccount({ avatar, division, name, notificationSlot, onProfile, profileLabel, rankLine, streak, tier, time }: {
  avatar: ReactNode;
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
    <Box data-design="sidebar-account" sx={s.account(time)}>
      <ButtonBase aria-label={profileLabel} data-design="sidebar-profile" onClick={onProfile} sx={s.profile}>
        <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1 }}>
          <NoelStudentAvatar division={division} tier={tier} time={time}>{avatar}</NoelStudentAvatar>
          <Box sx={{ minWidth: 0 }}>
            <Box sx={s.topRow}>{streak}</Box>
            <Typography sx={s.name} variant="subtitle2">{name}</Typography>
            {rankLine}
          </Box>
        </Box>
      </ButtonBase>
      <Box sx={s.bell}>{notificationSlot}</Box>
    </Box>
  );
}
