/* Where Tet sits on the staff home: the theme's banner and the greeting after a sign-in. */
import type { ComponentType } from "react";
import Box from "@mui/material/Box";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useNavigate } from "@tanstack/react-router";

import { usePart } from "@/components/seasonal/new-year/pack";
import { useSeasonMoment } from "@/components/seasonal/new-year/shared/use-season-moment";
import type { StaffBannerProps } from "@/components/seasonal/new-year/types";
import type { NewYearPhase } from "@/domain/seasonal/new-year-season";
import { canSendCampaigns } from "@/features/notification-campaigns/model/can-send-campaigns";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { adminPath, teacherPath } from "@/platform/workspaces/workspace-paths";
import { useNewYearPhase } from "@/themes/use-new-year-phase";

import { NewYearGreetingGate } from "./new-year-greeting-gate";

type Portal = "lcms" | "lms";

function Banner({ Part, phase, portal }: { Part: ComponentType<StaffBannerProps>; phase: NewYearPhase; portal: Portal }) {
  const navigate = useNavigate();
  const theme = useTheme();
  const moment = useSeasonMoment(phase, useMediaQuery(theme.breakpoints.down("md"), { noSsr: true }));
  const compose = portal === "lcms" ? adminPath("/notifications/compose") : teacherPath("/notifications/compose");
  return <Part {...moment} onWish={canSendCampaigns(portal) ? () => void navigate({ href: `${compose}?greeting=new-year` }) : undefined} />;
}

export function NewYearStaffSlot({ portal }: { portal: Portal }) {
  const phase = useNewYearPhase();
  const Part = usePart("staff-banner");
  if (!phase) return null;
  // Holds the banner's height while it loads; a chunk that fails leaves no gap.
  return (
    <>
      {Part === undefined ? <Box aria-hidden sx={{ flexShrink: 0, height: { xs: 132, md: 200 } }} /> : Part ? <Banner Part={Part} phase={phase} portal={portal} /> : null}
      {phase === "day" ? <NewYearGreetingGate accountId={getAuthScope(portal).accountId} role={portal === "lcms" ? "admin" : "teacher"} /> : null}
    </>
  );
}
