/* Colours, sizes and motion of the Tet theme "Thuyền hoa về bến" (approved demo: docs/design/tet-tay). */
import type { ChromeLook, ChromeSx, SeasonTime } from "@/components/seasonal/new-year/types";

import { thBase } from "./erg-new-year-swatches";

export const TH_ART_BASE = `${import.meta.env.BASE_URL}seasonal/new-year/thuyen/`;
export const TH_FONT = "ny-title-thuyen";
export const thFontFace = `@font-face{font-family:"${TH_FONT}";src:url(${TH_ART_BASE}title.woff2) format("woff2");font-weight:700;font-display:swap}`;

export const th = {
  ...thBase, redDeep: "#7E211D", redBrand: "#96281F", redShade: "#6B1C18", cream: "#FFF6E4", creamSoft: "#FFF8EC", creamLine: "#FFF3DC",
  gold: "#F4B82E", goldText: "#FFDD7A", goldDeep: "#E39A12", sign: "#9C2A22", signEdge: "#5C1412", signText: "#FFE9A8",
  ink: "#4A1C12", inkDark: "#2E1308", creamText: "#FBEBD0", plum: "#57405E", dusk: "#63475C", skyDay: "#A9D3DF", skyBank: "#AFD1D6",
  foam: "#FFF6DC", foamNight: "#E6A766", ripple: "#1E3A42", wood: "#2A150C", lampGlass: "#FFD27A", lampLight: "#FFB860",
  waterDay: "#8FC0BF", waterEve: "#7E5862", chip: "#F6E3DA", trackEdge: "#1F5661",
} as const;

/** SVG-only paints: lamp glow, the dusk colour matrix, the evening scrim. */
export const thSvg = {
  glow: ["#FFD58A", "#FFB050", "#FF9A30"],
  duskMatrix: ".82 0 0 0 .02  0 .7 0 0 .01  0 0 .66 0 .02  0 0 0 1 0",
  scrim: "#3A1E28",
  quay: { base: "#9A6A45", step: "#C2855F", lip: "#F4D8B2", pole: "#6B4430" },
  crown: { trunk: "#4A2B1E", leaf: "#6F8B35", petal: "#FFD23E", petalEdge: "#8A5A0C", heart: "#B8500C", pot: "#8E2A20", eye: "#1E0F0A" },
  paper: { light: "#FFFBF0", shade: "#E4CFA8", sail: "#FFF6E2", sailShade: "#D9C096", line: "#C0372B" },
} as const;

const still = { "@media (prefers-reduced-motion: reduce)": { "&, & *": { animation: "none !important", transition: "none !important" } } } as const;

/** Motion of the boats: intro glide, hand-in, resting bob. Put on the element that holds the drawings. */
export const thMotionSx = {
  "& .th-intro .th-mine, & .th-intro .th-come": { animation: "ny-th-glide 2.3s ease-in-out both" },
  "& .th-intro .th-refl": { animation: "ny-th-settle 2.4s ease-in-out both" },
  "& .th-handin .th-new": { animation: "ny-th-set .7s cubic-bezier(.3,.7,.3,1) both" },
  "& .th-handin .th-mine": { animation: "ny-th-dip 1.1s .45s ease-in-out both" },
  "& .th-ring": { opacity: 0 },
  "& .th-handin .th-ring": { animation: "ny-th-ripple 1s .5s ease-out both", transformBox: "fill-box", transformOrigin: "center" },
  "& .th-bob": { animation: "ny-th-bob 5.4s 2.4s ease-in-out infinite" },
  "& .th-bob.th-b2": { animationDelay: "3.1s", animationDuration: "6.6s" },
  "& .th-wave": { animation: "ny-th-wave 6s 2.6s ease-out infinite", opacity: 0, transformBox: "fill-box", transformOrigin: "center" },
  "& .th-paused *": { animationPlayState: "paused !important" },
  "@keyframes ny-th-glide": { "0%": { transform: "translate(-300px,0)" }, "72%": { transform: "translate(-14px,3px)" }, "86%": { transform: "translate(5px,-3px)" }, "100%": { transform: "translate(0,0)" } },
  "@keyframes ny-th-settle": { "0%": { opacity: 0, transform: "translate(-320px,5px)" }, "72%": { opacity: 0.7, transform: "translate(10px,0)" }, "86%": { transform: "translate(-5px,0)" }, "100%": { opacity: 1, transform: "translate(0,0)" } },
  "@keyframes ny-th-set": { "0%": { opacity: 0, transform: "translateY(-46px)" }, "30%": { opacity: 1 }, "80%": { transform: "translateY(3px)" }, "100%": { transform: "translateY(0)" } },
  "@keyframes ny-th-dip": { "0%, 100%": { transform: "translateY(0)" }, "30%": { transform: "translateY(6px)" }, "60%": { transform: "translateY(-3px)" }, "80%": { transform: "translateY(1px)" } },
  "@keyframes ny-th-ripple": { "0%": { opacity: 0.95, transform: "scale(.4)" }, "100%": { opacity: 0, transform: "scale(1.9)" } },
  "@keyframes ny-th-bob": { "0%, 100%": { transform: "translate(0,0)" }, "50%": { transform: "translate(0,3px)" } },
  "@keyframes ny-th-wave": { "0%": { opacity: 0, transform: "scale(.6)" }, "20%": { opacity: 0.8 }, "100%": { opacity: 0, transform: "scale(1.35)" } },
  ...still,
} as const;

/** The greeting line in its own font. */
export const thTitleSx = { fontWeight: "fontWeightBold", textTransform: "uppercase", "& .tn": { fontWeight: "inherit", lineHeight: 1 } } as const;
const narrow = "@media (max-width:1199.95px)";
const clamp = (lines: number) => ({ WebkitBoxOrient: "vertical", WebkitLineClamp: lines, display: "-webkit-box", overflow: "hidden", overflowWrap: "anywhere" }) as const;

export function thStudentSx(phone: boolean, evening: boolean) {
  return {
    root: { ...thMotionSx, color: evening ? th.creamText : th.ink, flexShrink: 0, height: phone ? "auto" : 280, position: "relative", zIndex: 1, ...(phone ? { bgcolor: evening ? th.plum : th.skyDay, borderRadius: "14px" } : null) },
    art: (phone ? { height: 148, mt: "6px", position: "relative" } : { inset: 0, position: "absolute" }) as ChromeSx,
    copy: (phone ? { px: "14px", pt: "10px" } : { left: 24, pointerEvents: "none", position: "absolute", top: 18, width: 300, zIndex: 1, [narrow]: { width: 250 } }) as ChromeSx,
    greeting: { color: evening ? th.goldText : th.redDeep, fontSize: phone ? 22 : 32, lineHeight: 1.18, mb: phone ? "2px" : "6px", ...(phone ? { "& .tg": { display: "block" } } : { [narrow]: { fontSize: 28 } }) },
    title: { color: evening ? th.goldText : th.redDeep, fontSize: phone ? 18 : 20, fontWeight: "fontWeightBold", lineHeight: 1.25, m: 0, mb: "4px", ...clamp(2) },
    detail: { fontSize: phone ? 13 : 14, lineHeight: 1.45, m: 0, maxWidth: phone ? "none" : 200, ...clamp(2) },
  } as const;
}

export function thStaffSx(phone: boolean, evening: boolean) {
  const color = evening ? th.goldText : th.redDeep;
  return {
    root: { ...thMotionSx, bgcolor: evening ? th.dusk : th.skyDay, borderRadius: "14px", color: evening ? th.creamText : th.ink, flexShrink: 0, height: phone ? 132 : 200, overflow: "hidden", position: "relative" },
    art: { inset: 0, position: "absolute" },
    copy: { alignItems: "flex-start", display: "flex", flexDirection: "column", gap: phone ? 0 : "6px", left: 0, position: "absolute", top: 0, ...(phone ? { pl: "12px", pt: "2px", width: "64%" } : { maxWidth: 440, minWidth: 300, pl: "24px", pr: "24px", pt: "8px", width: "44%" }) },
    greeting: { color, fontSize: phone ? 22 : 34, lineHeight: phone ? 1.25 : 1.3, ...(phone ? null : { "@media (min-width:1101px)": { whiteSpace: "nowrap" }, [narrow]: { fontSize: 29 } }) },
    text: { fontSize: phone ? 12 : 14, m: 0, maxWidth: 320, ...clamp(2) },
    button: { bgcolor: evening ? th.night : th.creamSoft, borderColor: evening ? th.gold : th.red, color: evening ? th.cream : th.redDeep, minHeight: 44, mt: phone ? "2px" : "6px", "&:hover": { bgcolor: evening ? th.night : th.cream, borderColor: evening ? th.gold : th.redDeep } },
  } as const;
}

/** Login: the river fills the wall, the greeting hangs on a painted sign above the card (the wall leaves 70px phone, 92px desktop). */
export function thLoginSx(phone: boolean) {
  return {
    root: { inset: 0, overflow: "hidden", pointerEvents: "none", position: "absolute", ...thMotionSx },
    sign: {
      bgcolor: th.sign, border: `3px solid ${th.signEdge}`, borderRadius: "12px", boxShadow: `inset 0 0 0 4px ${th.sign}, inset 0 0 0 6px ${th.gold}, 0 10px 24px rgba(60,16,10,.28)`,
      color: th.signText, position: "absolute", textAlign: "center", width: "max-content", left: "50%", maxWidth: "calc(100% - 32px)", transform: "translateX(-50%)",
      ...(phone ? { px: "12px", py: "4px", top: 14, "@media (max-width:359.95px)": { top: 2 } } : { px: "24px", py: "8px", top: 16, "@media (min-height:880px)": { maxWidth: 540, py: "14px", top: 40 } }),
    },
    greeting: { fontSize: phone ? 20 : 34, lineHeight: 1.3, ...(phone ? null : { "@media (min-height:880px)": { fontSize: 48 } }) },
  } as const;
}

export function thPopupSx(staff: boolean, phone: boolean, evening: boolean) {
  const panel = evening ? th.night : th.creamSoft;
  const scallop = `radial-gradient(34px 8px at 50% 100%, ${panel} 97%, transparent) 0 100% / 56px 8px repeat-x`;
  const stacked = !staff || phone;
  return {
    "& [data-tet-card]": { width: phone ? 340 : staff ? 680 : 420, "@media (max-height:600px)": phone ? { width: 288 } : {} },
    "& .th-tt": { color: evening ? th.creamText : th.ink, textAlign: "center", ...(stacked ? null : { alignItems: "flex-end", display: "flex", flexWrap: "wrap" }) },
    "& .th-pic": { lineHeight: 0, mb: "-2px", position: "relative", width: stacked ? "100%" : 400, zIndex: 1 },
    "& .th-pic svg": { display: "block", height: "auto", overflow: "visible", ...(stacked ? { marginLeft: "-4.76%", width: "109.52%" } : { marginLeft: "-19px", width: 438 }) },
    "& .th-panel": {
      bgcolor: panel, position: "relative", zIndex: 2,
      ...(stacked
        ? { p: phone ? "10px 16px 30px" : "14px 24px 34px", "&::before": { background: scallop, bottom: "100%", content: '""', height: 8, left: 0, position: "absolute", right: 0 } }
        : { alignItems: "flex-start", borderRadius: "0 20px 0 0", display: "flex", flexDirection: "column", height: 252, justifyContent: "center", p: "20px 26px", textAlign: "left", width: 280 }),
    },
    "& h2": { color: evening ? th.goldText : th.redDeep, fontSize: phone ? 20 : 23, fontWeight: "fontWeightBold", lineHeight: 1.3, m: 0, overflowWrap: "anywhere" },
    "& p": { fontSize: phone ? 14 : 15, lineHeight: 1.5, m: stacked ? "6px auto 12px" : "10px 0 18px", maxWidth: 300 },
    "& .tet-close .MuiTouchRipple-root": { display: "none" },
    "& .tet-close": { bgcolor: th.red, borderRadius: "10px", color: th.cream, minWidth: 150, "&:hover": { bgcolor: th.redDeep }, "&.Mui-focusVisible": { outline: `3px solid ${th.gold}`, outlineOffset: 2 } },
    "& .th-water": {
      alignItems: "flex-start", background: evening ? `linear-gradient(${th.waterEve}, ${th.plum})` : `linear-gradient(${th.waterDay}, ${th.trackEdge})`, borderRadius: "0 0 20px 20px", display: "flex", gap: phone ? "5px" : "14px",
      height: 62, justifyContent: "center", mt: stacked ? "-18px" : "-2px", overflow: "hidden", position: "relative", width: "100%", zIndex: 3,
    },
    "& .th-pb": { flex: "none", transition: "transform 1s cubic-bezier(.5,0,.8,.6), opacity 1s ease-in" },
    "& .th-pb svg": { display: "block", height: "auto", overflow: "visible", width: "100%" },
    "& .th-pb.is-gone": { opacity: 0, transform: "translate(130px,4px)" },
    "@media (prefers-reduced-motion: reduce)": { "& .th-pb": { transition: "none" } },
  } as const;
}

/* ---------- homework ---------- */
export function thSceneSx(phone: boolean, evening: boolean) {
  return {
    root: { ...thMotionSx, color: evening ? th.creamLine : th.ink, lineHeight: 0, position: "relative", width: "100%", "& > svg": { display: "block", height: "100%", width: "100%" } },
    text: { fontSize: phone ? 13 : 16, fontWeight: "fontWeightBold", left: phone ? 10 : 18, lineHeight: 1.4, m: 0, maxWidth: "62%", position: "absolute", top: phone ? 8 : 14 },
  } as const;
}

export function thRailSx(total: number, evening: boolean) {
  const dot = total > 10 ? 5 : 8;
  return {
    root: { alignItems: "center", display: "flex", gap: "10px", height: 52, maxWidth: 760, mx: "auto", pt: "6px", px: "12px", width: "100%" },
    river: { background: `${evening ? th.waterEve : th.waterDay} url(${TH_ART_BASE}${evening ? "bg-eve-ph" : "bg-day-ph"}.webp) center bottom / 1200px auto`, borderRadius: "10px", flex: 1, height: 40, minWidth: 0, pl: "32px", position: "relative", pr: "62px" },
    track: { height: "100%", position: "relative", "& i": { bgcolor: th.white, border: `${total > 10 ? 1 : 2}px solid ${th.trackEdge}`, borderRadius: "50%", bottom: 3, boxSizing: "border-box", height: dot, ml: `${-dot / 2}px`, position: "absolute", width: dot }, "& i.on": { bgcolor: th.red, borderColor: th.cream } },
    mover: { inset: 0, pointerEvents: "none", position: "absolute", transition: "transform 380ms ease-in-out", "& svg": { height: 40, left: -28, position: "absolute", top: -2, width: 58, zIndex: 1 }, "@media (prefers-reduced-motion: reduce)": { transition: "none" } },
    quay: { borderRadius: "0 0 10px 0", bottom: 0, height: 40, position: "absolute", right: 0, width: 48 },
    count: { bgcolor: th.white, borderRadius: "999px", color: th.redDeep, flex: "none", fontSize: 14, fontVariantNumeric: "tabular-nums", fontWeight: "fontWeightBold", lineHeight: 1.4, px: "10px", py: "4px" },
  } as const;
}

export function thGroundSx(phone: boolean, evening: boolean) {
  if (!phone) return { height: 108, lineHeight: 0, overflow: "hidden", "& > svg": { display: "block", height: "100%", width: "100%" }, "@media (max-height:800px)": { height: 84 } } as const;
  return {
    background: evening ? `linear-gradient(${th.waterEve}, ${th.plum})` : `repeating-linear-gradient(177deg, transparent 0, transparent 5px, rgba(255,246,208,.6) 5px, rgba(255,246,208,.6) 6px), linear-gradient(${th.skyBank}, ${th.waterDay})`,
    height: 16, mt: "6px",
  } as const;
}

/** After a sign-in the river covers the page while it changes; 1.2s in all. */
export function thLeaveSx(evening: boolean) {
  return {
    root: {
      animation: "ny-th-leave 1.2s linear both", bgcolor: evening ? th.dusk : th.skyDay, inset: 0, overflow: "hidden", pointerEvents: "none", position: "fixed", zIndex: 1600,
      backgroundImage: `url(${TH_ART_BASE}${evening ? "river-eve-ph" : "river-day-ph"}.webp)`, backgroundPosition: "center bottom", backgroundSize: "cover",
      "@keyframes ny-th-leave": { "0%": { opacity: 0 }, "12%, 80%": { opacity: 1 }, "100%": { opacity: 0 } },
    },
    greeting: { color: evening ? th.goldText : th.redDeep, fontSize: { xs: 28, md: 46 }, textShadow: evening ? `0 2px 6px ${th.inkDark}` : `0 0 8px ${th.cream}, 0 0 3px ${th.cream}`, position: "absolute", px: 2, textAlign: "center", top: "22%", width: "100%" },
    boat: {
      animation: "ny-th-sail 1.2s cubic-bezier(.45,0,.7,.4) both", bottom: "12%", left: "50%", ml: { xs: "-160px", md: "-280px" }, position: "absolute", width: { xs: 320, md: 560 },
      "@keyframes ny-th-sail": { "0%": { transform: "translateX(-12%)" }, "100%": { transform: "translateX(90vw)" } },
    },
  } as const;
}

/* ---------- menus ---------- */
type Ink = readonly [line: string, carve: string, inlay: string];
const INK = {
  day: [th.redDeep, th.cream, th.gold], on: [th.cream, th.red, th.goldDeep], eve: ["#F5CFA4", "#5A342E", "#D9921A"],
  eveOn: [th.cream, "#B33A2F", th.goldDeep], brand: [th.cream, th.redDeep, "#E8A520"], tile: [th.redDeep, th.cream, th.gold], water: [th.creamSoft, "#4F7F88", th.gold],
} satisfies Record<string, Ink>;
const ink = ([line, carve, inlay]: Ink) => ({ "--lic-line": line, "--lic-carve": carve, "--lic-inlay": inlay });

/** The "gỗ sơn" icon set: one drawing, the three inks come from the surface around it. */
export const thIconSx = {
  fill: "none", overflow: "visible", strokeLinecap: "round", strokeLinejoin: "round",
  "& .w": { fill: `var(--lic-line, ${th.redDeep})`, stroke: `var(--lic-line, ${th.redDeep})`, strokeWidth: 0.6 },
  "& .s": { fill: "none", stroke: `var(--lic-line, ${th.redDeep})`, strokeWidth: 2.2 },
  "& .k": { fill: "none", stroke: `var(--lic-carve, ${th.cream})`, strokeWidth: 1.4 },
  "& .k.bold": { strokeWidth: 2.2 },
  "& .kf": { fill: `var(--lic-carve, ${th.cream})`, stroke: "none" },
  "& .y": { fill: `var(--lic-inlay, ${th.gold})`, stroke: `var(--lic-line, ${th.redDeep})`, strokeWidth: 0.8 },
  "& .halo": { stroke: `var(--lic-carve, ${th.cream})`, strokeWidth: 1.2 },
} as const;

/** The icon of the page just opened is stamped once. */
const stamp = {
  "& [aria-current='page'] .lic": { animation: "ny-th-stamp .36s ease-out" },
  "& [aria-current='page'] .lic .m": { animation: "ny-th-part .38s ease-in-out", transformBox: "fill-box", transformOrigin: "center" },
  "@keyframes ny-th-stamp": { "0%, 100%": { transform: "scale(1)" }, "30%": { transform: "scale(.76)" }, "65%": { transform: "scale(1.14)" } },
  "@keyframes ny-th-part": { "0%, 100%": { transform: "rotate(0)" }, "35%": { transform: "rotate(-13deg)" }, "70%": { transform: "rotate(9deg)" } },
  "@media (prefers-reduced-motion: reduce)": { "& .lic, & .lic .m": { animation: "none !important" } },
} as const;

/** The flank of a boat: calm wood, plank edges only down the sides. */
const planks = "linear-gradient(90deg, rgba(107,68,48,.2), rgba(107,68,48,0) 4px, rgba(107,68,48,.22) 8px, rgba(255,255,255,.4) 9px, rgba(107,68,48,0) 11px, rgba(107,68,48,0) 96%, rgba(255,255,255,.4) 96.4%, rgba(107,68,48,.22) 96.8%, rgba(107,68,48,.06))";

function sidebar(time: SeasonTime, student: boolean) {
  const evening = time === "evening";
  const text = evening ? "#F9EBD3" : "#3B2317";
  const muted = evening ? "#E6CBB0" : "#6F4C38";
  const edge = evening ? "#7A4C40" : "#E2C9A4";
  const hover = evening ? "#6E443C" : "#EFDCB6";
  const active = evening ? "#B33A2F" : th.red;
  const card = evening ? "#3F2A38" : th.creamSoft;
  return {
    ...ink(evening ? INK.eve : INK.day),
    backgroundColor: evening ? "#5A342E" : "#F6E6CA", backgroundImage: planks, borderColor: edge, color: text,
    "& .MuiTypography-root": { color: muted },
    "& .MuiListItemButton-root:not([aria-current])": { color: text, "@media (hover: hover)": { "&:hover": { background: hover, color: text } } },
    "& .MuiListItemButton-root .MuiTypography-root": { color: "inherit" },
    "& .MuiListItemButton-root[aria-current]": { ...ink(evening ? INK.eveOn : INK.on), background: active, boxShadow: evening ? `0 2px 0 ${th.redShade}, 0 0 16px rgba(255,186,90,.45)` : `0 2px 0 ${th.redShade}`, color: th.cream, "@media (hover: hover)": { "&:hover": { background: th.redDeep } } },
    // The portal switcher is the boat's red bow plank.
    "& [aria-label^='Không gian']": { ...ink(INK.brand), background: `linear-gradient(180deg, ${th.redBrand}, ${th.redDeep})`, border: "none", boxShadow: `0 2px 0 ${th.creamLine}, 0 5px 0 ${th.gold}`, mb: "5px", position: "relative", "&:hover": { bgcolor: th.redBrand }, "& .MuiTypography-root, & > .MuiSvgIcon-root": { color: th.cream } },
    "& .erg-brand-tile": { ...ink(INK.tile), background: th.cream, color: th.redDeep },
    ...(student
      ? {
          // The brand row, right under the mai spray, is the red bow plank here.
          "& .th-top + div": {
            ...ink(INK.brand), background: `linear-gradient(180deg, ${th.redBrand}, ${th.redDeep})`, borderRadius: "12px", boxShadow: `0 2px 0 ${th.creamLine}, 0 5px 0 ${th.gold}`, marginBottom: "14px", paddingBottom: "8px", paddingTop: "8px",
            "& > div:first-of-type": { background: th.cream, color: th.redDeep, boxShadow: "none" },
            "& .MuiTypography-root, & .MuiIconButton-root": { color: th.cream },
          },
          "& [data-design='sidebar-profile']": { bgcolor: card, borderColor: edge, "& .MuiTypography-root": { color: text } },
          "& [data-design='streak-nudge'] .MuiTypography-root": { color: "inherit" },
          "& .noel-account": {
            ...ink(INK.water), backgroundColor: evening ? th.plum : "#4F7F88", backgroundImage: "repeating-linear-gradient(180deg, transparent 0, transparent 9px, rgba(255,240,200,.22) 9px, rgba(255,240,200,.22) 11px)", border: "none", borderRadius: "0 0 14px 14px", mt: 0, position: "relative",
            "& .MuiTypography-root, & .MuiButtonBase-root": { color: th.creamSoft, textShadow: "0 1px 2px #1E302B" },
          },
        }
      : {
          // The pots stand on the gunwale above search and account, as in the demo.
          "& .erg-nav-bottom": { order: 1 },
          "& .erg-nav-badge": { backgroundColor: evening ? th.goldText : th.red, color: evening ? th.ink : th.cream },
          "& .erg-nav-bottom > .MuiButtonBase-root:not(.MuiIconButton-root)": { bgcolor: evening ? "#6A443C" : th.creamSoft, borderColor: evening ? "#8E5E50" : edge, color: evening ? th.creamText : muted, "& .MuiTypography-root": { color: "inherit" } },
          "& .erg-nav-bottom > div:last-of-type": { ...ink(evening ? INK.eve : INK.day), backgroundColor: card, ...(evening ? { boxShadow: `inset 0 2px 0 ${th.gold}` } : null), "& .MuiTypography-root": { color: muted }, "& .MuiTypography-root:first-of-type": { color: text }, "& .MuiIconButton-root": { color: muted } },
          "& .erg-nav-bottom .MuiAvatar-root": { backgroundColor: evening ? th.goldText : th.chip, color: evening ? th.ink : th.redDeep },
          ...(evening ? { boxShadow: "0 10px 30px rgba(74,28,18,.28)" } : null),
        }),
    ...stamp,
  };
}

export function thChrome(time: SeasonTime, student: boolean): Pick<ChromeLook, "sidebarSx" | "dockSx" | "tileSx"> {
  const evening = time === "evening";
  const dark = evening && !student;
  return {
    sidebarSx: sidebar(time, student),
    dockSx: {
      ...ink(dark ? INK.eve : INK.day), borderColor: "#E7C9A4",
      ...(dark ? { backgroundColor: "#5A342E", borderColor: "#8E5E50", boxShadow: "0 8px 28px rgba(74,28,18,.35)" } : null),
      "& button": { color: dark ? "#F9EBD3" : th.redDeep },
      "& button[data-selected]": { ...ink(dark ? INK.eveOn : INK.on), bgcolor: dark ? "#B33A2F" : th.red, color: th.cream, "& .MuiTypography-root": { color: th.cream }, "@media (hover: hover)": { "&:hover": { bgcolor: th.redDeep } } },
      "& .erg-dock-avatar": { bgcolor: dark ? th.goldText : th.chip, color: dark ? th.ink : th.redDeep },
      ...stamp,
    },
    tileSx: {
      badge: { bgcolor: th.red, color: th.cream },
      icon: { ...ink(dark ? INK.eve : INK.day), bgcolor: dark ? "#5F3A34" : th.chip, border: dark ? "1px solid #8E5E50" : "none", color: dark ? "#F9EBD3" : th.redDeep },
    },
  };
}

// The pots stand inside their own box so they never cover a menu row; a short window keeps only the gunwale.
export const thFootSx = (student: boolean, evening: boolean) => ({
  flexShrink: 0, height: student ? 121 : 62, mt: student ? "auto" : 0, pointerEvents: "none", position: "relative",
  ...(evening && !student ? { background: "radial-gradient(60px 34px at 22% 80%, rgba(255,190,90,.55), transparent), radial-gradient(60px 34px at 78% 80%, rgba(255,190,90,.55), transparent)" } : null),
  "& img": { bottom: 9, position: "absolute", width: "auto" },
  "& i": { bgcolor: th.red, borderBottom: `2px solid ${th.creamLine}`, borderTop: `3px solid #E8876A`, bottom: 0, height: 11, left: 0, position: "absolute", right: 0 },
  "@media (max-height:799.95px)": { height: 11, "& img": { display: "none" } },
}) as const;

export const thSpraySx = (student: boolean) => ({ height: 0, position: "relative", zIndex: 2, "& img": { pointerEvents: "none", position: "absolute", right: student ? -10 : 30, top: student ? -18 : 0, width: student ? 64 : 46 } }) as const;
