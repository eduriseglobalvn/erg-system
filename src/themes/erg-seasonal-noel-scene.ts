import { keyframes } from "@mui/material/styles";

import { noel } from "@/themes/erg-seasonal-noel";
import { EASE, noelTitleSx, rise, STILL } from "@/themes/erg-seasonal-noel-title";

/** Colours only the banner uses, kept out of the app shell bundle. */
export const noelScene = {
  plumSoft: "#4F3A55",
  today: "#2F6650",
  openTag: "#FFF0C2",
  openTagText: "#7A5A12",
  tagPin: "#F3B7A8",
  bulb: "#FFE9A8",
  glow: "rgba(255, 214, 120, 0.7)",
  ornaments: ["#E2574A", "#F2B84B", "#6FB7E8", "#FFFFFF"],
  confetti: ["#F2B84B", "#E2574A", "#2F6650", "#6FB7E8"],
} as const;

// Styles for the interactive Christmas scene. Text sizes live here, like the other seasonal tokens.
const twinkle = keyframes`from { opacity: 0.2; transform: translate(-50%, -50%) scale(0.6); }`;
const knock = keyframes`0%, 70%, 100% { transform: none; } 76% { transform: rotate(-5deg); } 82% { transform: rotate(5deg); } 88% { transform: rotate(-3deg); }`;
const shake = keyframes`25% { transform: translateX(-5px); } 75% { transform: translateX(5px); }`;
const drop = keyframes`from { transform: translate(-50%, -300%) scale(0); }`;
const pop = keyframes`from { opacity: 0; transform: translate(-50%, -80%) scale(0.6); }`;

const POP = "cubic-bezier(0.34, 1.56, 0.64, 1)";

export const noelSceneSx = {
  root: { bgcolor: noel.sky, borderRadius: "20px", height: { xs: 230, md: "auto" }, isolation: "isolate", overflow: "hidden", position: "relative" },
  stage: { aspectRatio: "1600 / 420", height: { xs: "100%", md: "auto" }, position: { xs: "absolute", md: "relative" }, right: { xs: 0, md: "auto" }, top: { xs: 0, md: "auto" }, width: { xs: "auto", md: "100%" } },
  art: { display: "block", height: "100%", inset: 0, position: "absolute", width: "100%" },
  canvas: { height: "100%", inset: 0, pointerEvents: "none", position: "absolute", width: "100%" },
  words: { display: "flex", flexDirection: "column", gap: 0.75, left: { xs: 16, md: "3%" }, position: "absolute", top: "50%", transform: "translateY(-50%)", width: { xs: "60%", md: "44%" }, zIndex: 3 },
  title: noelTitleSx,
  lead: { animation: `${rise} 1s ${EASE} 0.12s both`, color: noelScene.plumSoft, display: { xs: "none", md: "block" }, maxWidth: "38ch", [STILL]: { animation: "none" } },
  tags: { animation: `${rise} 1s ${EASE} 0.24s both`, display: "flex", flexWrap: "wrap", gap: 1, mt: 1, [STILL]: { animation: "none" } },
  tag: { background: noel.white, border: 0, borderRadius: "10px", boxShadow: "0 3px 0 rgba(58, 39, 69, 0.18), 0 8px 14px rgba(58, 39, 69, 0.14)", color: noel.plum, cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: 700, height: 38, minWidth: 56, p: "0 12px", position: "relative", transition: `transform 0.3s ${POP}`, "&::before": { background: noelScene.tagPin, borderRadius: "50%", boxShadow: `inset 0 0 0 1.5px ${noel.white}`, content: '""', height: 8, left: "50%", ml: "-4px", position: "absolute", top: -5, width: 8 }, "&:hover": { transform: "translateY(-3px) rotate(-2deg)" }, "&:focus-visible": { outline: `3px solid ${noel.white}`, outlineOffset: 2 }, [STILL]: { transition: "none" } },
  tagToday: { animation: `${knock} 2.4s ease-in-out infinite`, background: noelScene.today, color: noel.white, [STILL]: { animation: "none" } },
  tagOpen: { background: noelScene.openTag, color: noelScene.openTagText },
  tagShake: { animation: `${shake} 0.4s` },
  leftDays: { animation: `${rise} 1s ${EASE} 0.3s both`, color: noel.plumMuted, display: { xs: "none", md: "block" }, fontSize: 13, mt: 0.5, "& b": { color: noel.berry, fontWeight: 700 }, [STILL]: { animation: "none" } },
  hotspot: { background: "none", border: 0, borderRadius: "10px", cursor: "pointer", p: 0, position: "absolute", WebkitTapHighlightColor: "transparent", zIndex: 2, "&:focus-visible": { outline: `3px solid ${noel.white}` } },
  bulb: { animation: `${twinkle} 1.8s ease-in-out infinite alternate`, aspectRatio: "1", bgcolor: noelScene.bulb, borderRadius: "50%", boxShadow: `0 0 10px 4px ${noelScene.glow}`, pointerEvents: "none", position: "absolute", transform: "translate(-50%, -50%)", width: "0.9%", [STILL]: { animation: "none" } },
  ornament: { animation: `${drop} 0.6s ${POP} both`, aspectRatio: "1", border: `2px solid ${noel.white}`, borderRadius: "50%", pointerEvents: "none", position: "absolute", transform: "translate(-50%, -50%)", width: "1.7%", [STILL]: { animation: "none" } },
  bubble: { animation: `${pop} 0.35s ${POP} both`, bgcolor: noel.white, borderRadius: "12px", boxShadow: "0 8px 20px rgba(58, 39, 69, 0.25)", color: noel.plum, fontSize: 13, fontWeight: 600, maxWidth: 220, position: "absolute", px: 1.5, py: 0.875, transform: "translate(-50%, -100%)", width: "max-content", zIndex: 4, [STILL]: { animation: "none" } },
} as const;
