import { keyframes } from "@mui/material/styles";

import { ergEnterpriseTokens as t } from "./erg-enterprise-tokens";
import type { NoelTime } from "@/domain/seasonal/noel-season";
import { noel } from "./erg-seasonal-noel";
import { breathe } from "./erg-seasonal-noel-art";

// "Chuyến tàu Noel" on the student home. The picture is 1120 x 360; stops sit every 125 units from x = 150.
// It is drawn 761.6px wide on a computer (narrower only when the page is) and 470px on a phone.
const DESK_WIDTH = 761.6;
const PHONE_WIDTH = 470;
/** The home stops are smaller than the homework screens' ones. */
const small = { height: 28, width: 28 } as const;
const stopX = (slot: number) => 150 + (slot - 1) * 125;
const INK = "#0B2F39";
export const ROLL_MS = 1600;
const AMBER = "#F2B84B";
const STILL = "@media (prefers-reduced-motion: reduce)";

const arrive = keyframes`from { transform: translateX(-45%); } to { transform: none; }`;
const rock = keyframes`0%, 100% { transform: none; } 12% { transform: translateY(-2px) rotate(-0.9deg); } 28% { transform: rotate(0.8deg); } 44% { transform: translateY(-1px) rotate(-0.6deg); } 62% { transform: rotate(0.4deg); } 80% { transform: rotate(-0.2deg); }`;
const twinkle = keyframes`0%, 100% { opacity: 0.95; } 50% { opacity: 0.15; }`;
const glowUp = keyframes`from { opacity: 0; }`;
const snowPast = keyframes`from { transform: translate(0, 0); } to { transform: translate(30px, 400px); }`;
const puff = keyframes`0% { opacity: 0; transform: scale(0.4); } 15% { opacity: 0.95; } 100% { opacity: 0; transform: translate(-190%, -230%) scale(2.1); }`;

const dot = (done: boolean) => ({
  alignItems: "center",
  bgcolor: done ? AMBER : "#173F49",
  border: `2px solid ${done ? "#FFF1CF" : "#B9DADD"}`,
  borderRadius: "50%",
  color: done ? "#2B1C00" : noel.white,
  display: "flex",
  fontSize: 13,
  fontWeight: 600,
  height: 30,
  justifyContent: "center",
  lineHeight: 1,
  position: "relative" as const,
  width: 30,
});
const plainButton = { alignItems: "center", background: "none", border: 0, cursor: "pointer", display: "flex", fontFamily: "inherit", justifyContent: "center", p: 0, WebkitTapHighlightColor: "transparent" } as const;
/** A breathing halo behind the next stop. */
const pulse = { "&::before": { animation: `${breathe} 2.6s ease-in-out infinite`, background: "radial-gradient(circle, rgba(255, 205, 110, 0.95) 40%, rgba(255, 205, 110, 0) 72%)", borderRadius: "50%", content: '""', height: 44, left: "50%", m: "-22px 0 0 -22px", position: "absolute", top: "50%", width: 44, [STILL]: { animation: "none" } } } as const;
const nextRim = { borderColor: AMBER };
/** Lamplight around a handed-in stop, fading in when it lights. */
const halo = { "&::before": { ...pulse["&::before"], animation: `${glowUp} 0.6s ease-out` } } as const;
const ring = { boxShadow: `0 0 0 3px ${noel.white}, 0 0 0 5px #0F4C5C` };

const lamp = (slot: number, done: boolean, selected: boolean, next: boolean) =>
  ({
    ...plainButton,
    height: 44,
    left: `${stopX(slot) / 11.2}%`,
    m: "-22px 0 0 -22px",
    position: "absolute",
    top: "76.7%",
    width: 44,
    zIndex: 3,
    ...(next ? pulse : {}),
    ...(done ? halo : {}),
    "& span": { ...dot(done), ...(next ? nextRim : {}), ...(selected ? ring : {}) },
    "&:focus-visible": { outline: "none", "& span": ring },
  }) as const;

export const noelTrainSx = {
  card: { bgcolor: "background.paper", border: { xs: `1px solid ${t.color.border}`, md: 0 }, borderRadius: `${t.radius.card}px`, overflow: "hidden" },
  // The background is the top of the picture's sky: a scaled-down picture leaves a strip of it above.
  view: (mobile: boolean, time: NoelTime) => ({ bgcolor: time === "evening" ? "#103F55" : "#6DBECB", height: mobile ? 100 : 204, isolation: "isolate", overflow: "hidden", position: "relative" }) as const,
  /**
   * Computer: pinned right, its bottom 50 units below the frame, and scaled down rather than cropping the first stop.
   * Phones see a 470px wide picture, panned so the train is in view.
   */
  world: (mobile: boolean, slot: number) =>
    mobile
      ? ({ left: `clamp(calc(100% - ${PHONE_WIDTH}px), calc(50% - ${Math.round(((stopX(slot) - 30) / 1120) * PHONE_WIDTH)}px), 0px)`, position: "absolute", top: -47, width: PHONE_WIDTH } as const)
      : ({ bottom: 0, position: "absolute", right: 0, transform: `translateY(${(50 / 360) * 100}%)`, width: `min(100%, ${DESK_WIDTH}px)` } as const),
  tile: (mobile: boolean, index: number) => {
    const width = mobile ? PHONE_WIDTH : DESK_WIDTH;
    const height = (width * 360) / 1120;
    return { height: "100%", overflow: "hidden", position: "absolute", right: width + (index * width) / 2, top: 0, transform: index % 2 ? "none" : "scaleX(-1)", width: width / 2 + 0.5, "& img": { height, left: 0, maxWidth: "none", position: "absolute", top: mobile ? -47 : -6.8, width } } as const;
  },
  art: { display: "block", height: "auto", width: "100%" },
  lit: { animation: `${glowUp} 0.9s ease-out`, height: "100%", left: 0, pointerEvents: "none", position: "absolute", top: 0, width: "100%" },
  /** Greeting and progress line written on the picture's sky. */
  words: (time: NoelTime) => ({ color: time === "evening" ? "#FFF6DD" : INK, left: 24, maxWidth: 470, pointerEvents: "none", position: "absolute", right: 24, textShadow: time === "evening" ? "0 1px 3px rgba(5, 30, 44, 0.9)" : "0 0 4px rgba(255, 255, 255, 0.85)", top: 12, zIndex: 3 }) as const,
  greeting: { fontFamily: noel.script, fontSize: 31, fontWeight: 700, lineHeight: 1.15, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  glow: { animation: `${breathe} 4.3s ease-in-out infinite`, height: "100%", left: 0, pointerEvents: "none", position: "absolute", top: 0, width: "100%", [STILL]: { animation: "none" } },
  star: (x: number, y: number, index: number) => ({ animation: `${twinkle} ${2.3 + index * 0.7}s ease-in-out ${-index * 0.9}s infinite`, aspectRatio: "1", bgcolor: noel.white, clipPath: "polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%)", left: `${x}%`, position: "absolute", top: `${y}%`, width: "1.3%", [STILL]: { animation: "none" } }) as const,
  storm: { inset: 0, overflow: "hidden", pointerEvents: "none", position: "absolute", zIndex: 4 },
  stormFlake: (index: number) => ({ animation: `${snowPast} ${1.6 + (index % 5) * 0.35}s linear ${-((index * 0.77) % 2.3)}s infinite`, bgcolor: noel.white, borderRadius: "50%", height: 4 + (index % 3) * 2, left: `${(index * 29 + 3) % 100}%`, position: "absolute", top: -10, width: 4 + (index % 3) * 2, [STILL]: { display: "none" } }) as const,
  greetingPhone: { color: "primary.main", fontFamily: noel.script, fontSize: 24, fontWeight: 700, lineHeight: 1.25 },
  train: (slot: number, rolling: boolean) => ({ height: "28%", left: "30%", position: "absolute", top: "41.39%", transform: `translateX(${(((slot - 5) * 125) / 370) * 100}%)`, transition: rolling ? `transform ${ROLL_MS}ms cubic-bezier(0.25, 0.55, 0.2, 1)` : "none", width: "33.04%", zIndex: 2 }) as const,
  /** `holding`: the progress roll is on, so the usual arrival from the left stays out of its way. */
  trainButton: (holding: boolean) => ({ ...plainButton, animation: holding ? "none" : `${arrive} 1.4s cubic-bezier(0.2, 0.7, 0.2, 1)`, display: "block", height: "100%", position: "relative", width: "100%", "&:focus-visible": { borderRadius: "8px", outline: `3px solid ${noel.white}` }, [STILL]: { animation: "none" } }) as const,
  // The drawing is wider than its button: headlight, steam and window light spill past the 330 x 90 train.
  body: (tooting: boolean) => ({ animation: tooting ? `${rock} 1.5s ease-in-out` : "none", display: "block", left: 0, maxWidth: "none", position: "absolute", top: "-11.1%", transformOrigin: "45% 82%", width: "110.3%", [STILL]: { animation: "none" } }) as const,
  puff: (index: number) => ({ animation: `${puff} 1.2s ease-out ${index * 0.18}s both`, bgcolor: noel.white, borderRadius: "50%", left: "87%", pointerEvents: "none", position: "absolute", pt: "7%", top: "-6%", width: "7%", [STILL]: { display: "none" } }) as const,
  lamp,
  homeLamp: (slot: number, done: boolean, selected: boolean, next: boolean) => {
    const base = lamp(slot, done, selected, next);
    return { ...base, "& span": { ...base["& span"], ...small } };
  },
  row: { bgcolor: t.color.primarySofter, display: "flex", position: "relative", "&::before": { bgcolor: "#8ED1D6", content: '""', height: 2, left: "6%", position: "absolute", right: "6%", top: 22 } },
  rowStop: (done: boolean, selected: boolean, next: boolean) =>
    ({ ...plainButton, flex: "1 1 0", height: 46, maxWidth: 64, minWidth: 0, mx: "auto", position: "relative", ...(next ? pulse : {}), ...(done ? halo : {}), "& span": { ...dot(done), ...small, ...(done ? { borderColor: "#B97F14" } : {}), ...(next ? nextRim : {}), ...(selected ? ring : {}) }, "&:focus-visible": { outline: "none", "& span": ring } }) as const,
  caption: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  captionPhone: { lineHeight: "20px", overflow: "hidden", px: 1.5, py: 1, textOverflow: "ellipsis", whiteSpace: "nowrap", "& .MuiTypography-root": { fontSize: 13 } },
  ticket: { bgcolor: "background.paper", border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.card}px`, display: "grid", gridTemplateColumns: { xs: "repeat(3, minmax(0, 1fr))", lg: "1.1fr repeat(3, minmax(0, 1fr))" }, overflow: "hidden" },
  ticketName: { alignItems: "center", bgcolor: t.color.primarySofter, color: "primary.main", display: { xs: "none", lg: "flex" }, gap: 1.75, px: 3, py: 1.5 },
  /** A stub between two punched notches; the notches show the page ground. */
  stub: {
    alignItems: "center",
    borderLeft: `1px solid ${t.color.border}`,
    display: "flex",
    gap: 1.75,
    justifyContent: "flex-start",
    minHeight: 72,
    position: "relative",
    px: { xs: 2, lg: 3 },
    py: 1.5,
    textAlign: "left",
    "&:first-of-type": { borderLeft: { xs: 0, lg: `1px solid ${t.color.border}` } },
    "&::before, &::after": { bgcolor: t.color.surfaceMuted, border: `1px solid ${t.color.border}`, borderRadius: "50%", content: '""', height: 20, left: -10, position: "absolute", width: 20 },
    "&::before": { top: -11 },
    "&::after": { bottom: -11 },
    "&:first-of-type::before, &:first-of-type::after": { display: { xs: "none", lg: "block" } },
    "&:hover": { bgcolor: t.color.surfaceMuted },
  },
  number: { color: "primary.main", fontSize: 36, fontVariantNumeric: "tabular-nums", fontWeight: 700, lineHeight: 1.1 },
} as const;
