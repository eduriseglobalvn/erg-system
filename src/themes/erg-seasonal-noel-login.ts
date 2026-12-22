import { keyframes } from "@mui/material/styles";

import { breathe } from "./erg-seasonal-noel-art";
import { noel } from "./erg-seasonal-noel";
import { STILL } from "./erg-seasonal-noel-title";

// Sign-in page scene and the train that leaves it.
const roll = keyframes`from { transform: translateX(-100vw); }`;
const PHONE = "@media (max-width: 767px)";
const TRAIN_W = "clamp(270px, 21vw, 325px)";
const RAIL = "0.75vw";

const stars = [[8, 14], [17, 31], [26, 9], [33, 22], [64, 8], [72, 27], [81, 12], [89, 34], [95, 19], [44, 4]]
  .map(([x, y], i) => `radial-gradient(${1 + (i % 2)}px ${1 + (i % 2)}px at ${x}% ${y}%, ${noel.white} 99%, transparent)`)
  .join(", ");

export const noelLoginSx = {
  scene: (evening: boolean) => ({ backgroundImage: evening ? stars : "none", inset: 0, overflow: "hidden", pointerEvents: "none", position: "absolute" }) as const,
  clouds: { height: "48%", left: 0, position: "absolute", top: 0, width: "100%", [PHONE]: { height: "17%", top: 34 } },
  village: { aspectRatio: "1600 / 480", bottom: 0, left: 0, position: "absolute", width: "100%", [PHONE]: { left: "-113%", width: "230%" } },
  layer: { display: "block", height: "100%", left: 0, position: "absolute", top: 0, width: "100%" },
  glow: { animation: `${breathe} 4.3s ease-in-out infinite`, [STILL]: { animation: "none" } },
  rail: { borderBottom: "2px solid #8FAFB4", borderTop: "3px solid #173F49", bottom: `calc(${RAIL} - 5px)`, height: 5, left: 0, position: "absolute", right: 0, [PHONE]: { bottom: "calc(1.72vw - 5px)" } },
  /** Left of the card (which is 420px wide) when there is room, along the bottom edge otherwise. */
  trainAt: { aspectRatio: "330 / 90", bottom: RAIL, left: `max(8px, calc(50vw - 210px - ${TRAIN_W} * 1.1 - 24px))`, pointerEvents: "none", width: TRAIN_W, [PHONE]: { bottom: "1.72vw", width: 182 } },
  trainArt: { left: 0, position: "absolute", top: "-11.1%", width: "110.3%" },
  arrive: { animation: `${roll} 2.6s cubic-bezier(0.15, 0.55, 0.3, 1) 0.2s backwards`, [STILL]: { animation: "none" } },
} as const;
