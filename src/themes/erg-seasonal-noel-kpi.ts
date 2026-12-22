import { keyframes } from "@mui/material/styles";

import { ergEnterpriseTokens as t } from "./erg-enterprise-tokens";
import { noel, NOEL_ART } from "./erg-seasonal-noel";
import { STILL } from "./erg-seasonal-noel-title";

const rise = keyframes`from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; }`;
const wag = keyframes`0%, 100% { transform: rotate(0); } 25% { transform: rotate(-12deg); } 75% { transform: rotate(12deg); }`;
const twinkle = keyframes`0%, 100% { transform: scale(1); } 40% { transform: scale(1.22) rotate(6deg); }`;

/** One colour per card, all from the banner: brick wall, spruce, slate roof, dusk sky. White text is at least 5:1 on each. */
const CELLS = [noel.brick, noel.spruce, noel.slate, noel.dusk] as const;

const HOVER = [
  { animation: `${twinkle} 0.8s ease-in-out 2` },
  { animation: `${wag} 0.7s ease-in-out 2` },
  { animation: `${twinkle} 0.8s ease-in-out 2` },
  { animation: `${wag} 0.7s ease-in-out 2`, transformOrigin: "50% 10%" },
] as const;

export const noelKpiSx = {
  root: { display: "grid", gap: 1.75, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" } },
  cell: (index: number) =>
    ({
      animation: `${rise} 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) ${index * 70}ms both`,
      // The icon stands on a snowdrift along the foot of the card.
      background: `url(${NOEL_ART}drift.svg) bottom / 100% 48px no-repeat ${CELLS[index % 4]}`,
      border: 0,
      borderRadius: `${t.radius.card}px`,
      color: noel.white,
      cursor: "default",
      display: "block",
      minHeight: 180,
      overflow: "hidden",
      p: 2.75,
      pb: 6,
      position: "relative",
      textAlign: "left",
      width: "100%",
      "& .noel-icon": { bottom: 32, color: noel.white, height: 60, position: "absolute", right: 16, transformOrigin: "50% 90%", width: 60 },
      "&:hover .noel-icon": HOVER[index % 4],
      "&.MuiButtonBase-root": { cursor: "pointer" },
      "&.Mui-focusVisible": { outline: `2px solid ${noel.gold}`, outlineOffset: 2 },
      [STILL]: { animation: "none", "& .noel-icon": { animation: "none !important" } },
    }) as const,
  label: { fontSize: 13, fontWeight: 500, opacity: 0.9 },
  // Four characters ("100%") must fit half of a 320px screen.
  value: { "@media (max-width: 359.95px)": { fontSize: 36 }, fontSize: 48, fontVariantNumeric: "tabular-nums", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.1, mt: 1.25 },
  hint: { fontSize: 13, maxWidth: "calc(100% - 60px)", mt: 0.75, opacity: 0.92 },
} as const;
