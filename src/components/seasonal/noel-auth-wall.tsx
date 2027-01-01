import Typography from "@mui/material/Typography";

import { NoelLoginScene } from "@/components/seasonal/noel-login-scene";
import { NoelScriptFont } from "@/components/seasonal/noel-script-font";
import { noelTitleSx } from "@/themes/erg-seasonal-noel-title";

/** The winter wall's own parts, fetched at Christmas only. The sign-in page has its station scene instead of the village. */
export function NoelAuthWall({ signIn }: { signIn: boolean }) {
  return (
    <>
      <NoelScriptFont />
      {signIn ? null : <NoelLoginScene />}
    </>
  );
}

export function NoelAuthHello({ color }: { color: string }) {
  return (
    <Typography component="p" sx={{ ...noelTitleSx, color, textAlign: "center" }}>
      Giáng sinh an lành!
    </Typography>
  );
}
