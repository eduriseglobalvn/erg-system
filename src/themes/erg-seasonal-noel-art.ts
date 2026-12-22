import { keyframes } from "@mui/material/styles";

import { noel } from "./erg-seasonal-noel";
import { STILL } from "./erg-seasonal-noel-title";

// The moving Christmas art shared by the student home, the sign-in page and the hand-over after it.
const spin = keyframes`to { transform: rotate(360deg); }`;
const steam = keyframes`0% { opacity: 0; transform: translate(140%, 80%) scale(0.5); } 30% { opacity: 0.85; } 100% { opacity: 0; transform: translate(-220%, -90%) scale(1.5); }`;
const drift = keyframes`0% { opacity: 0; transform: translate(0, 0); } 15% { opacity: 0.95; } 80% { opacity: 0.8; } 100% { opacity: 0; transform: translate(9px, var(--fall)); }`;
export const breathe = keyframes`50% { opacity: 0.55; }`;

const percent = (value: number, of: number) => `${(value / of) * 100}%`;
// The train drawing is 364 x 122 and starts 10 units above its origin.
const inTrain = (x: number, y: number) => ({ left: percent(x, 364), position: "absolute" as const, top: percent(y + 10, 122) });
const spoke = "linear-gradient(#9DBFC3, #9DBFC3)";

export const noelArtSx = {
  train: { aspectRatio: "364 / 122", display: "block", position: "relative", width: "100%" },
  fill: { display: "block", height: "100%", inset: 0, position: "absolute", width: "100%" },
  cone: { ...inTrain(317, 24), background: "linear-gradient(90deg, rgba(255, 230, 174, 0.75), rgba(255, 230, 174, 0))", clipPath: "polygon(0 36%, 100% 0, 100% 100%, 0 49%)", height: percent(60, 122), width: percent(103, 364) },
  wheel: (x: number, y: number, r: number, rolling: boolean) => ({
    ...inTrain(x - r + 2, y - r + 2),
    animation: rolling ? `${spin} 0.8s linear infinite` : "none",
    aspectRatio: "1",
    background: `${spoke} center / 100% 1px no-repeat, ${spoke} center / 1px 100% no-repeat`,
    width: percent(2 * (r - 2), 364),
    [STILL]: { animation: "none" },
  }),
  steam: (x: number, y: number, r: number, index: number) => ({
    ...inTrain(x - r, y - r),
    animation: `${steam} ${[2.9, 3.4, 4.1][index]}s ease-out ${[0, 0.8, 1.9][index]}s infinite both`,
    aspectRatio: "1",
    bgcolor: noel.white,
    borderRadius: "50%",
    width: percent(2 * r, 364),
    [STILL]: { display: "none" },
  }),
  /** A flake drifting down `fall` pixels from the top of its box; `index` spreads position, size and speed. */
  flake: (index: number, fall: number) => ({
    "--fall": `${fall - (index % 4) * 3}px`,
    animation: `${drift} ${4 + (index % 5) * 0.9}s linear ${-((index * 2.2) % 7)}s infinite`,
    bgcolor: noel.white,
    borderRadius: "50%",
    height: 3 + (index % 3),
    left: `${(index * 37 + 9) % 100}%`,
    opacity: 0,
    position: "absolute",
    top: -5,
    width: 3 + (index % 3),
    [STILL]: { display: "none" },
  }),
} as const;
