import { keyframes } from "@mui/material/styles";

import { noel } from "./erg-seasonal-noel";

export const rise = keyframes`from { opacity: 0; transform: translateY(18px); }`;
export const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
export const STILL = "@media (prefers-reduced-motion: reduce)";

/** Hand-lettered greeting, shared by the banner and the sign-in page. */
export const noelTitleSx = { animation: `${rise} 1s ${EASE} both`, color: noel.plum, fontFamily: noel.script, fontSize: { xs: 28, md: "clamp(30px, 3.4vw, 48px)" }, fontWeight: 700, lineHeight: 1.1, [STILL]: { animation: "none" } } as const;
