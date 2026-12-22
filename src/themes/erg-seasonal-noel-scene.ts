import { keyframes } from "@mui/material/styles";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { noel } from "@/themes/erg-seasonal-noel";
import { EASE, noelTitleSx, rise, STILL } from "@/themes/erg-seasonal-noel-title";

/** Colours only the banner uses, kept out of the app shell bundle. */
export const noelScene = {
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

const POP = "cubic-bezier(0.34, 1.56, 0.64, 1)";
/** Below md, written as a max-width query so it only ever takes things away from the desktop banner. */
const PHONE = "@media (max-width: 899.95px)";

// The 1600 x 420 art is drawn 800px wide on a computer and 576px on a phone, lifted 75 units.
const art = { height: { xs: 151.2, md: 210 }, position: "absolute", top: { xs: -27, md: -37.5 }, width: { xs: 576, md: 800 } } as const;
/** Width of one mirrored copy of the art's empty left 590 units. */
const TILE = { xs: 212.4, md: 295 } as const;

export const noelSceneSx = {
  root: { bgcolor: noel.sky, borderRadius: `${t.radius.card}px`, height: { xs: 112, md: 164 }, isolation: "isolate", overflow: "hidden", position: "relative" },
  stage: { ...art, right: { xs: -97.2, md: 0 } },
  tile: (i: number) => ({ height: "100%", overflow: "hidden", position: "absolute", right: { xs: 478.8 + i * TILE.xs, md: 800 + i * TILE.md }, top: 0, transform: i % 2 ? "none" : "scaleX(-1)", width: { xs: TILE.xs + 0.5, md: TILE.md + 0.5 }, "& img": { ...art, left: 0, maxWidth: "none" } }) as const,
  art: { display: "block", height: "100%", inset: 0, position: "absolute", width: "100%" },
  canvas: { height: "100%", inset: 0, pointerEvents: "none", position: "absolute", width: "100%" },
  words: { left: { xs: 16, md: 28 }, maxWidth: { md: "max(260px, calc(100% - 500px))" }, position: "absolute", top: { xs: 16, md: 26 }, zIndex: 3 },
  title: { ...noelTitleSx, fontSize: { xs: 25, md: "clamp(28px, 3vw, 38px)" }, lineHeight: 1.15 },
  wide: { [PHONE]: { display: "none" } },
  narrow: { display: { md: "none" } },
  row: { alignItems: "center", animation: `${rise} 1s ${EASE} 0.24s both`, display: "flex", flexWrap: "wrap", gap: 1, mt: 2, [PHONE]: { display: "none" }, [STILL]: { animation: "none" } },
  tag: { background: noel.white, border: 0, borderRadius: `${t.radius.control}px`, boxShadow: "0 3px 0 rgba(58, 39, 69, 0.18), 0 8px 14px rgba(58, 39, 69, 0.14)", color: noel.plum, cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: 700, height: 36, minWidth: 52, p: "0 12px", position: "relative", transition: `transform 0.3s ${POP}`, "&::before": { background: noelScene.tagPin, borderRadius: "50%", boxShadow: `inset 0 0 0 1.5px ${noel.white}`, content: '""', height: 8, left: "50%", ml: "-4px", position: "absolute", top: -5, width: 8 }, "&:hover": { transform: "translateY(-3px) rotate(-2deg)" }, "&:focus-visible": { outline: `3px solid ${noel.white}`, outlineOffset: 2 }, [STILL]: { transition: "none" } },
  tagToday: { animation: `${knock} 2.4s ease-in-out infinite`, background: noelScene.today, color: noel.white, [STILL]: { animation: "none" } },
  tagOpen: { background: noelScene.openTag, color: noelScene.openTagText },
  tagShake: { animation: `${shake} 0.4s` },
  line: { color: noel.plum, fontSize: 13, fontWeight: 600, ml: 1, "& b": { color: noel.berry, fontWeight: 700 } },
  /** Phone only: a 44px hit area around a 32px button. */
  pill: { background: "none", border: 0, cursor: "pointer", display: { md: "none" }, fontFamily: "inherit", fontSize: 13, fontWeight: 700, height: 44, p: 0, "& span": { background: noelScene.today, borderRadius: `${t.radius.control}px`, boxShadow: "0 3px 0 rgba(58, 39, 69, 0.18)", color: noel.white, display: "inline-flex", alignItems: "center", height: 32, px: 1.5 }, "&:focus-visible": { outline: `3px solid ${noel.white}` } },
  hotspot: { background: "none", border: 0, borderRadius: `${t.radius.control}px`, cursor: "pointer", p: 0, position: "absolute", WebkitTapHighlightColor: "transparent", zIndex: 2, "&:focus-visible": { outline: `3px solid ${noel.white}` }, [PHONE]: { display: "none" } },
  bulb: { animation: `${twinkle} 1.8s ease-in-out infinite alternate`, aspectRatio: "1", bgcolor: noelScene.bulb, borderRadius: "50%", boxShadow: `0 0 10px 4px ${noelScene.glow}`, pointerEvents: "none", position: "absolute", transform: "translate(-50%, -50%)", width: "0.9%", [STILL]: { animation: "none" } },
  ornament: { animation: `${drop} 0.6s ${POP} both`, aspectRatio: "1", border: `2px solid ${noel.white}`, borderRadius: "50%", pointerEvents: "none", position: "absolute", transform: "translate(-50%, -50%)", width: "1.7%", [STILL]: { animation: "none" } },
} as const;
