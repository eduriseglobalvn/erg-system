import { keyframes } from "@mui/material/styles";

import { noel } from "./erg-seasonal-noel";
import { STILL } from "./erg-seasonal-noel-title";

// Its own small file: the page colours and the snow are all the first download needs of the sign-in scene.
const fall = keyframes`to { transform: translate(24px, 105vh); }`;
const PHONE = "@media (max-width: 767px)";

export const noelAuthSx = {
  sky: { day: noel.sky, evening: "#0F4C5C" },
  hello: { day: "#3A2440", evening: "#FFF6DD" },
} as const;

/** Flake `i` of 28; phones keep the first 16. */
export const noelSnowSx = (i: number) =>
  ({
    animation: `${fall} ${9 + (i % 6) * 2}s linear ${-((i * 11) % 17)}s infinite`,
    bgcolor: noel.white,
    borderRadius: "50%",
    height: 3 + (i % 4),
    left: `${(i * 37) % 100}%`,
    opacity: 0.85,
    position: "absolute",
    top: -12,
    width: 3 + (i % 4),
    [PHONE]: { display: i < 16 ? "block" : "none" },
    [STILL]: { display: "none" },
  }) as const;
