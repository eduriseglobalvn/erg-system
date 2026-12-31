/* Today's sign-in scene and its colour variables; the wall under it is erg-auth-backdrop.css. Lazy: nothing of it rides in the shell. */
import { useEffect } from "react";
import GlobalStyles from "@mui/material/GlobalStyles";
import useMediaQuery from "@mui/material/useMediaQuery";

import { preloadNoelHandover } from "@/components/seasonal/noel-handover-store";
import { activeStaffTheme } from "@/domain/seasonal/new-year-theme";
import { ergSchemeCssVars } from "@/themes/erg-color-schemes";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { loadStaffPart, usePart } from "../pack";
import type { LoginProps, NewYearPhase } from "../types";
import { useSeasonMoment } from "./use-season-moment";

// Lacquer red for whatever reads the colour variables; auth-page-layout does the same for the MUI palette.
const RED = {
  ...ergSchemeCssVars("new-year"),
  "--erg-shadow-focus": `0 0 0 3px ${t.color.primary}`,
  // A red ring would vanish into the red button without the gap.
  "& .MuiButton-contained.Mui-focusVisible": { boxShadow: "none", outline: `2px solid ${t.color.primary}`, outlineOffset: 2 },
};

function Scene({ Login, phase, signIn }: { Login: React.ComponentType<LoginProps>; phase: NewYearPhase; signIn: boolean }) {
  const moment = useSeasonMoment(phase, useMediaQuery("(max-width:767.95px)", { noSsr: true }));
  return <Login {...moment} signIn={signIn} />;
}

export default function LoginSlot({ phase, signIn }: { phase: NewYearPhase; signIn: boolean }) {
  const Login = usePart("login", activeStaffTheme);
  // After the scene, so neither competes with it: the leave overlay, then the menu art the portal opens with.
  const rendered = Login !== undefined;
  useEffect(() => {
    if (signIn && rendered) void preloadNoelHandover().then(() => loadStaffPart("chrome"));
  }, [signIn, rendered]);
  return (
    <>
      <GlobalStyles styles={{ "main[data-new-year]": RED }} />
      {Login ? <Scene Login={Login} phase={phase} signIn={signIn} /> : null}
    </>
  );
}
