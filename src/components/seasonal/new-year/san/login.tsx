/* Sign-in: the front of the house with its doors open, the greeting on the lacquered board above. */
import Box from "@mui/material/Box";

import { sanArt as C, sanLogin, sanTitleSx } from "@/themes/erg-seasonal-new-year-san";

import { GreetingLine } from "../shared/greeting-line";
import type { LoginProps } from "../types";
import { Doors, Img, lightSx, Petals, TitleFont } from "./art";

export default function Login({ greeting, phone, time }: LoginProps) {
  const eve = time === "evening" ? "eve" : "day";
  const look = sanLogin(phone);
  return (
    <Box data-testid="new-year-scene" sx={look.root}>
      <TitleFont />
      <Box aria-hidden component="svg" data-time={time} focusable="false" preserveAspectRatio="xMidYMax slice" sx={{ display: "block", height: "100%", width: "100%" }} viewBox={phone ? "0 0 375 667" : "0 0 1440 900"}>
        {phone ? (
          <>
            <Img height={667} name={`loginph-${eve}`} width={375} />
            <Doors h={484} ratio={0.245} w={295} x={40} y={96} />
            <Petals at={[[50, 130], [320, 100], [30, 260]]} />
          </>
        ) : (
          <>
            <Img height={900} name={`login-${eve}`} width={1440} />
            <Box component="polygon" fill={C.lamp} opacity=".28" points="500,782 940,782 1120,900 320,900" sx={lightSx} />
            <Doors h={514} ratio={0.5} w={484} x={478} y={232} />
            <Img height={900} name={`front-${eve}`} width={1440} />
            <Petals at={[[250, 380], [330, 520], [1110, 340], [1180, 520], [420, 300], [1050, 260]]} />
          </>
        )}
      </Box>
      <Box sx={look.board}>
        <GreetingLine font="ny-title-san" sx={[sanTitleSx, look.greeting]} text={greeting} />
      </Box>
    </Box>
  );
}
