/* Tết, day 3 "Sân nhà ngày Tết": every colour and size of the theme (approved demo docs/design/tet-tay/san.*). */
import type { SystemStyleObject } from "@mui/system";
import type { Theme } from "@mui/material/styles";

import type { ChromeLook, ThemeSwatch } from "@/components/seasonal/new-year/types";
import type { NoelTime } from "@/domain/seasonal/noel-season";

export const SAN_ASSETS = `${import.meta.env.BASE_URL}seasonal/new-year/san/`;
export const SAN_FONT = "ny-title-san";
export const sanFontFace = { "@font-face": { fontDisplay: "swap", fontFamily: SAN_FONT, fontWeight: 400, src: `url(${SAN_ASSETS}title.woff2) format("woff2")` } } as const;
const url = (name: string) => `url(${SAN_ASSETS}${name}.webp)`;

export const sanArt = {
  red: "#A8322A", redDeep: "#7E211D", redDark: "#5C1412", maroon: "#8E241D", trim: "#C9584A",
  cream: "#FFF3DC", paper: "#FFFDF8", card: "#FFF8EA", gold: "#FFC94A", goldPale: "#FFDD7A", yellow: "#F4B82E", yellowDeep: "#D9921A",
  wood: "#5A2E1A", woodPale: "#C89A6A", woodEdge: "#6B4430", tag: "#7E4A2C", shade: "#3A1008", ink: "#424245",
  wall: "#F6DCC8", wallStaff: "#F7E0CC", wallNight: "#4A2A26", tail: "#D58A3F", sun: "#FFE27A", light: "#FFE9A6", lamp: "#FFE39A",
  iconA: "#A8322A", iconB: "#C57F10", seam: "salmon",
} as const;
const C = sanArt;

const NIGHT = { side: "#5A3630", panel: "#47272A", text: "#FBEBD8", muted: "#D6BBA8", line: "#7A524A", iconA: "#FFCDB4", iconB: "#F4B82E", badge: "#FFDD7A", badgeInk: "#4A1C14", alert: "#FFA48F" } as const;
const DAY = { side: "#FBEFDF", panel: "#FFFDF8", text: "#3B241C", muted: "#74564A", line: "#E6CDB4", iconA: C.iconA, iconB: C.iconB } as const;
const LACQUER = `repeating-linear-gradient(177deg,transparent 0,transparent 6px,rgba(60,6,4,.16) 7px,transparent 9px),linear-gradient(#B73A2E,#98281F)`;
const lit = { "--lic-a": C.cream, "--lic-b": C.gold } as const;
const night = { "--lic-a": NIGHT.iconA, "--lic-b": NIGHT.iconB } as const;
const dim = { filter: "brightness(.76) saturate(.95)" } as const;
const hover = (styles: object) => ({ "@media (hover: hover)": { "&:hover": styles } });

/** The house front: lime wall, two red pillars, the selected row a lacquered board. */
const shortWindow = "@media (max-height:820px)";
function side(time: NoelTime, staff: boolean): ChromeLook["sidebarSx"] {
  const eve = time === "evening";
  const tone = eve ? NIGHT : DAY;
  const pillar = `repeating-linear-gradient(180deg,transparent 0,transparent 37px,rgba(60,10,8,.28) 38px,transparent 41px),linear-gradient(90deg,#C4483A,#8E241D 60%,#6A1915)`;
  const glow = eve ? "radial-gradient(200px 130px at 50% 0,rgba(255,190,90,.2),transparent),radial-gradient(220px 170px at 50% 96%,rgba(255,180,80,.18),transparent)" : "radial-gradient(120px 90px at 20% 30%,rgba(255,255,255,.55),transparent)";
  const active = {
    background: LACQUER, borderRadius: "6px", color: C.cream, ...lit,
    boxShadow: `inset 0 1px 0 #D9685A,inset 0 0 0 ${eve ? `1px ${C.gold}` : "3px rgba(92,20,18,.55)"},0 3px 0 ${C.redDark},0 7px 10px rgba(92,20,18,.25)`,
    "& .MuiTypography-root": { color: C.cream },
    ...hover({ background: LACQUER }),
  };
  return {
    background: `${glow},${tone.side}`, borderColor: eve ? "#3C211D" : tone.line, borderRadius: "6px 6px 14px 14px", color: tone.text,
    ...(eve ? night : { "--lic-a": tone.iconA, "--lic-b": tone.iconB }),
    "&::before, &::after": { background: pillar, bottom: 0, content: '""', pointerEvents: "none", position: "absolute", top: 0, width: 7, zIndex: 2, ...(eve ? dim : null) },
    "&::before": { left: 0 },
    "&::after": { right: 0 },
    "& .MuiTypography-root": { color: tone.text },
    "& .MuiListItemButton-root:not([aria-current])": { color: tone.text, "& .MuiTypography-root": { color: "inherit" }, ...hover({ backgroundColor: eve ? "rgba(255,221,122,.14)" : "#F6E3DA", color: tone.text }) },
    "& [aria-current='page']": active,
    "& hr": { borderColor: tone.line },
    "& .san-eave, & .san-step": eve ? dim : {},
    ...(staff
      ? {
          "& nav > div > div.MuiTypography-root": { color: tone.muted },
          "& .erg-brand-tile": { background: C.red, borderRadius: "8px", color: C.cream, ...(eve ? { boxShadow: `inset 0 0 0 1px ${C.gold}` } : null) },
          "& .erg-nav-badge": eve ? { backgroundColor: NIGHT.badge, color: NIGHT.badgeInk } : { backgroundColor: C.red, color: C.cream },
          "& .erg-nav-bottom [aria-label='Tìm kiếm']": { backgroundColor: tone.panel, borderColor: eve ? "#A07A68" : tone.line, color: tone.text },
          "& .erg-nav-bottom > div.MuiBox-root": { backgroundColor: tone.panel },
          "& .erg-nav-bottom .MuiIconButton-root": { color: tone.text },
          "& .erg-nav-bottom .MuiAvatar-root": eve ? { backgroundColor: NIGHT.badge, color: NIGHT.badgeInk } : { backgroundColor: C.red, color: C.cream },
          "& .san-step": { height: 48, ...(eve ? dim : null) },
          [shortWindow]: { "& .san-step": { display: "none" } },
        }
      : {
          // The eave hangs over the whole card, above the workspace switcher when there is one.
          "&&": { paddingTop: "44px" },
          "& .san-head": { display: "none" },
          "& nav > .MuiTypography-root": { color: tone.muted },
          "& [data-design='sidebar-profile']": { backgroundColor: tone.panel, ...(eve ? { borderColor: tone.line } : null), "& .MuiTypography-root": { color: tone.text } },
          "& .noel-account": { borderColor: tone.line, "& .MuiTypography-root": { color: tone.muted }, "& .MuiIconButton-root": { color: tone.text } },
          "& > div .MuiIconButton-root": { color: tone.text },
          ...(eve ? { "& .san-step": { filter: "brightness(.72) saturate(.9)" } } : null),
          "@media (max-height:960px)": { "& .san-step": { height: 40 } },
          // On a short window the still life gives its room to the menu.
          [shortWindow]: { "& .san-step": { display: "none" } },
        }),
  };
}

const tiles = (time: NoelTime): ChromeLook["tileSx"] =>
  time === "evening"
    ? { icon: { bgcolor: NIGHT.side, color: NIGHT.text, ...night }, badge: { bgcolor: NIGHT.badge, color: NIGHT.badgeInk } }
    : { icon: { bgcolor: "#FBEFDF", color: C.redDeep }, badge: { bgcolor: C.red, color: C.cream } };

const activeDock = (ring: boolean) => ({ bgcolor: C.red, color: C.cream, ...lit, ...(ring ? { boxShadow: `inset 0 0 0 1px ${C.gold}` } : null), "& .MuiTypography-root": { color: C.cream }, ...hover({ bgcolor: C.redDeep }) });

export const sanStaffLook = (time: NoelTime): Omit<ChromeLook, "Top" | "Foot"> => ({
  sidebarSx: side(time, true),
  dockSx:
    time === "evening"
      ? { bgcolor: NIGHT.side, borderColor: "#3C211D", ...night, "& > button": { color: NIGHT.text }, "& > button[data-selected]": activeDock(true), "& .erg-dock-avatar": { bgcolor: NIGHT.badge, color: NIGHT.badgeInk } }
      : { "& > button[data-selected]": activeDock(false), "& .erg-dock-avatar": { bgcolor: "#F6E3DA", color: C.redDeep } },
  tileSx: tiles(time),
});

/** The student dock stays white in the evening, as approved. It is wrapped by a box, hence "nav". */
export const sanStudentLook = (time: NoelTime): Omit<ChromeLook, "Top" | "Foot"> => ({
  sidebarSx: side(time, false),
  dockSx: { "& nav > button[data-selected]": activeDock(false), "& .erg-dock-avatar": { bgcolor: "#F6E3DA", color: C.redDeep } },
  tileSx: tiles(time),
});

const swatch = (page: string, surface: string, border: string, text: string, textMuted: string): ThemeSwatch => ({
  color: { surfaceSubtle: page, surface, border, primary: C.red, text, textMuted, success: "#2F7D46", danger: "#D92D20" },
});
export const sanSwatches: Record<NoelTime, ThemeSwatch> = {
  day: swatch("#FDF7EE", "#FFFFFF", "#EADBC8", DAY.text, DAY.muted),
  evening: swatch(C.wallNight, NIGHT.side, NIGHT.line, NIGHT.text, NIGHT.muted),
};

export const sanSidebarArt = {
  eave: { display: "block", height: "auto", left: -10, pointerEvents: "none", position: "absolute", top: 0, width: "calc(100% + 20px)", zIndex: 3 },
  head: { flexShrink: 0, height: 34 },
  step: { display: "block", flexShrink: 0, objectFit: "cover", objectPosition: "50% 100%", width: "100%" },
} as const;

/* ---------- banners ---------- */
const still = "@media (prefers-reduced-motion: reduce)";
const phoneUp = "@media (max-width:1199.95px)";
const once = (name: object, value: string) => ({ animation: `${name} ${value}`, [still]: { animation: "none" } });

export const sanTitleSx = { "& .tn": { fontWeight: 400, lineHeight: 1 }, fontWeight: 400 } as const;

const clamp = (lines: number) => ({ display: "-webkit-box", overflow: "hidden", WebkitBoxOrient: "vertical", WebkitLineClamp: lines }) as const;

export const sanStudent = (eve: boolean, phone: boolean) => ({
  root: { bgcolor: eve ? C.wallNight : C.wall, borderRadius: "14px", flexShrink: 0, height: phone ? "auto" : 276, mt: phone ? 0 : "34px", position: "relative", ...(phone ? { display: "flex", flexDirection: "column" } : null) },
  art: (phone ? { height: 154, order: 2, position: "relative" } : { inset: 0, position: "absolute" }) as SystemStyleObject<Theme>,
  bg: { borderRadius: phone ? "0 0 14px 14px" : "14px", inset: 0, overflow: "hidden", position: "absolute", transform: "translateZ(0)" },
  tree: { aspectRatio: "340 / 316", bottom: 0, height: phone ? "100%" : "119%", overflow: "visible", pointerEvents: "none", position: "absolute", right: phone ? 0 : 6, width: "auto", ...(phone ? null : { [phoneUp]: { height: "108%" } }) },
  dim: eve ? { filter: "brightness(.84)" } : {},
  copy: {
    color: eve ? C.cream : DAY.text, zIndex: 1,
    ...(phone ? { p: "14px 16px 4px" } : { left: 28, maxWidth: 380, position: "absolute", top: 62, [phoneUp]: { left: 18, maxWidth: 260, top: 60 } }),
  } as SystemStyleObject<Theme>,
  greeting: { color: eve ? C.goldPale : C.redDeep, fontSize: phone ? 23 : 32, lineHeight: phone ? 1.3 : 1.16, mb: "4px", ...(phone ? { "& .tg": { display: "block" } } : { [phoneUp]: { fontSize: 26 } }) },
  title: { color: eve ? C.goldPale : C.redDeep, fontSize: phone ? 18 : 20, fontWeight: 700, lineHeight: 1.2, m: 0, overflowWrap: "anywhere", ...(phone ? null : clamp(1)) },
  // Desktop words must end above the wainscot, so long ones are cut rather than wrapped on.
  detail: { fontSize: phone ? 13 : 14, lineHeight: 1.45, m: 0, mt: phone ? "4px" : 0, ...(phone ? null : { ...clamp(2), [phoneUp]: { fontSize: 13 } }) },
} as const);

export const sanStaff = (eve: boolean, phone: boolean) => ({
  root: { bgcolor: eve ? C.wallNight : C.wallStaff, borderRadius: "14px", flexShrink: 0, height: phone ? 132 : 196, overflow: "hidden", position: "relative" },
  gate: { aspectRatio: phone ? "316 / 200" : "340 / 200", bottom: 0, height: phone ? 100 : "100%", position: "absolute", right: phone ? -4 : 10, width: "auto", ...(phone ? null : { [phoneUp]: { height: "88%" } }) },
  dim: eve ? { filter: "brightness(.82)" } : {},
  copy: {
    color: eve ? C.cream : DAY.text, left: phone ? 10 : 24, maxWidth: phone ? "calc(100% - 170px)" : 440, position: "absolute", top: 21,
    ...(phone ? null : { "@media (min-width:1101px)": { maxWidth: "none", top: 40 }, [phoneUp]: { left: 18, maxWidth: "calc(100% - 350px)", top: 20 } }),
  },
  greeting: { color: eve ? C.goldPale : C.redDeep, fontSize: phone ? 21 : 34, lineHeight: 1.25, ...(phone ? null : { "@media (min-width:1101px)": { whiteSpace: "nowrap" }, [phoneUp]: { fontSize: 27 } }) },
  sub: { fontSize: 14, m: 0, mt: "4px", ...(phone ? null : { [phoneUp]: { fontSize: 13, mt: 0 } }) },
  wish: { bgcolor: C.paper, border: "1px solid", borderColor: eve ? C.gold : C.red, borderRadius: "10px", color: C.redDeep, mt: phone ? "2px" : "6px", minHeight: 44, px: phone ? 1.5 : 2.25, "&:hover": { bgcolor: C.cream, borderColor: C.red } },
  drift: { bgcolor: C.yellow, borderRadius: "50% 50% 50% 50% / 65% 65% 35% 35%", height: 13, opacity: 0, pointerEvents: "none", position: "absolute", right: phone ? 165 : 350, top: 14, width: 10 },
  fly: { background: C.red, borderRadius: "3px", boxShadow: `inset 0 0 0 2px ${C.red},inset 0 0 0 3px ${C.cream},0 4px 8px rgba(58,16,8,.3)`, height: 36, pointerEvents: "none", position: "absolute", width: 26, zIndex: 3, "&::before": { background: C.gold, borderRadius: "50%", content: '""', height: 8, left: 9, position: "absolute", top: 12, width: 8 } },
});
export { once as sanOnce, still as sanStill };

/* ---------- sign-in scene ---------- */
export const sanLogin = (phone: boolean) => ({
  root: { inset: 0, overflow: "hidden", position: "absolute" },
  board: {
    bgcolor: C.maroon, border: phone ? "3px solid" : "5px solid", borderColor: C.redDark, borderRadius: "8px", boxShadow: `inset 0 0 0 3px ${C.maroon},inset 0 0 0 4px ${C.trim}`,
    color: C.cream, left: "50%", maxWidth: "calc(100% - 24px)", position: "absolute", textAlign: "center", top: 6, transform: "translateX(-50%)", width: "max-content",
    px: phone ? 2 : 4, py: phone ? 0.25 : 0.5,
    "@media (min-width:768px) and (min-height:900px)": { py: 2, top: "4vh", width: 576, "& .tg": { display: "block" } },
  },
  greeting: { fontSize: phone ? 19 : 34, lineHeight: phone ? 1.25 : 1.35, "@media (min-width:768px) and (min-height:900px)": { fontSize: 50, lineHeight: 1.24 }, ...(phone ? { "& .tg": { display: "block" } } : null) },
} as const);

/* ---------- popup: red envelope ---------- */
export const sanPopup = (eve: boolean, landscape: boolean) => ({
  "& .tet-scrim": { background: eve ? "radial-gradient(60% 50% at 50% 50%,rgba(255,180,80,.28),transparent),rgba(52,18,22,.84)" : "rgba(42,16,12,.6)" },
  "& [data-tet-card]": { height: landscape ? 420 : 540, width: landscape ? 680 : 420, maxWidth: "calc(100vw - 16px)" },
  "& .tl-env": { pointerEvents: "none", position: "absolute", top: 0, right: landscape ? "auto" : 46, bottom: landscape ? 34 : 20, left: landscape ? 24 : 46, ...(landscape ? { transform: "rotate(-7deg)", width: 232 } : { "@media (max-width:599.95px)": { left: 70, right: 4 } }), ...(eve && landscape ? { filter: "brightness(.88)" } : null) },
  "& .tl-under": { zIndex: landscape ? 3 : 1 },
  "& .tl-over": { zIndex: 4 },
  "& svg": { display: "block", overflow: "visible" },
  "& .tl-fill": { height: "100%", left: 0, position: "absolute", top: 0, width: "100%" },
  "& .tl-flap": { left: 0, position: "absolute", right: 0 },
  "& .tl-flap-open": { height: landscape ? 70 : 96, top: 0, transformOrigin: "50% 100%" },
  "& .tl-flap-shut": { height: landscape ? 220 : 330, top: landscape ? 70 : 96, transform: "scaleY(0)", transformOrigin: "50% 0", "& svg": { filter: "drop-shadow(0 6px 6px rgba(40,6,3,.4))" } },
  "& .tl-back": { background: `linear-gradient(#4E0F0C,${C.maroon} 45%)`, borderRadius: "0 0 14px 14px", bottom: 0, boxShadow: "0 2px 0 #5E1410,0 24px 44px rgba(24,4,2,.55),inset 1px 0 rgba(255,170,150,.45)", left: 0, position: "absolute", right: 0, top: landscape ? 70 : 96 },
  "& .tl-pocket": { bottom: 0, left: 0, position: "absolute", right: 0, top: landscape ? 176 : 312, "& svg": { filter: "drop-shadow(0 -5px 6px rgba(40,6,3,.35))" } },
  "& .tl-thiep": {
    background: eve && landscape ? "#FBE8C6" : "#FFF9EC", borderRadius: "12px", boxShadow: "inset 0 1px 0 #fff,0 2px 0 #D9BF92,0 -8px 22px rgba(30,6,3,.35)", position: "absolute", textAlign: "center", zIndex: 2,
    ...(landscape ? { height: 372, left: 214, p: "12px 24px 12px 56px", right: 6, top: 22 } : { height: 300, left: 62, p: "8px 12px", right: 62, top: 50, "@media (max-width:599.95px)": { left: 80, right: 14 } }),
  },
  "& .tl-scene": { display: "block", height: "auto", m: "0 auto 8px", maxWidth: 380, width: "100%" },
  "& h2": { color: "#8E2620", fontSize: landscape ? 28 : 27, fontWeight: 700, lineHeight: 1.25, m: 0, overflowWrap: "anywhere", "@media (max-width:599.95px)": { fontSize: 21 } },
  "& p": { color: "#4A2A1C", fontSize: 14, lineHeight: 1.45, m: 0, mt: "6px" },
  "& .tl-spray": { filter: "drop-shadow(0 0 2px rgba(255,214,160,.7)) drop-shadow(0 4px 5px rgba(40,6,3,.35))", pointerEvents: "none", position: "absolute", zIndex: 0 },
  "& .tl-spray-a": landscape ? { left: -124, top: 110, width: 260 } : { left: -128, top: 190, width: 260, "@media (max-width:599.95px)": { left: -4, top: 208, transform: "rotate(10deg)", width: 138 } },
  "& .tl-spray-b": { transform: "scaleX(-1)", ...(landscape ? { right: -66, top: -44, width: 190 } : { right: -56, top: -30, width: 196, "@media (max-width:599.95px)": { display: "none" } }) },
  "& .tl-tray": { height: 120, position: "absolute", zIndex: 6, ...(landscape ? { bottom: -14, left: 120, width: 260 } : { bottom: -4, left: "50%", ml: "-120px", width: 270, "@media (max-width:599.95px)": { ml: "-78px", width: 222 } }) },
  "& .tet-close": {
    bgcolor: C.cream, borderRadius: "10px", boxShadow: "0 3px 0 #D9B57C,0 8px 14px rgba(40,6,3,.3)", color: "#7E1F1B", position: "absolute", width: 180, zIndex: 7, "&:hover": { bgcolor: C.paper }, "&.Mui-focusVisible": { outline: `3px solid ${C.gold}`, outlineOffset: "3px" },
    ...(landscape ? { right: 42, top: 326 } : { left: "50%", ml: "-70px", top: 372, "@media (max-width:599.95px)": { ml: "-48px", width: 162 } }),
  },
  "& .tl-seed": { transition: "transform .4s cubic-bezier(.4,-.6,.8,.6), opacity .3s ease-in .1s" },
  "& .tl-seed.tl-eaten": { opacity: 0, transform: "translateY(-40px) rotate(40deg)" },
  "& .tl-husk": { opacity: 0, transition: "opacity .2s .25s" },
  "& .tl-husk.tl-eaten": { opacity: 1 },
  [still]: { "& .tl-seed, & .tl-husk": { transition: "none" } },
});

/* ---------- homework player ---------- */
const TILE = `${C.cream} url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2040%2040%27%3E%3Cg%20fill%3D%27%235E8A86%27%3E%3Cpath%20d%3D%27M0%200h13A13%2013%200%200%201%200%2013zM40%200v13A13%2013%200%200%201%2027%200zM40%2040H27a13%2013%200%200%201%2013-13zM0%2040V27a13%2013%200%200%201%2013%2013z%27/%3E%3C/g%3E%3Cpath%20d%3D%27M20%205l4%2011%2011%204-11%204-4%2011-4-11-11-4%2011-4z%27%20fill%3D%27%23B5453A%27/%3E%3Ccircle%20cx%3D%2720%27%20cy%3D%2720%27%20r%3D%274%27%20fill%3D%27%23F4B82E%27/%3E%3C/svg%3E") center/32px 32px`;
const shade = (eve: boolean) => (eve ? { filter: "brightness(.82) saturate(1.1)" } : null);

export const sanQuiz = {
  // Never taller than 200px, so the start button stays on a 700px-high laptop; a wide card crops the sky, not the table.
  welcome: (eve: boolean) => ({
    background: eve ? C.wallNight : C.wall, overflow: "hidden", position: "relative",
    "& > img, & > svg": { display: "block", height: "100%", inset: 0, objectFit: "cover", objectPosition: "50% 100%", position: "absolute", width: "100%", ...shade(eve) },
  }),
  welcomeNumber: (two: boolean) => ({ fill: C.red, fontSize: two ? 76 : 108, fontWeight: 700, textAnchor: "middle" }),
  garland: (eve: boolean) => ({
    background: eve ? C.wallNight : C.wall, borderRadius: "14px", maxWidth: 900, mx: "auto", position: "relative", textAlign: "center",
    "& > img": { borderRadius: "14px", display: "block", height: "100%", objectFit: "cover", width: "100%", ...shade(eve) },
  }),
  line: (kind: "list" | "result", phone: boolean) => ({
    alignItems: "flex-start", display: "flex", justifyContent: "space-between", position: "absolute",
    ...(kind === "list" ? { left: phone ? "5%" : "8%", right: phone ? "5%" : "8%", top: phone ? 36 : 52 } : { left: phone ? "4%" : "11%", right: phone ? "24%" : "30%", top: phone ? "41%" : "44%" }),
  }),
  card: (state: "done" | "new" | "waiting", kind: "list" | "result", phone: boolean) => {
    const big = kind === "result" && state === "new";
    const w = kind === "list" ? (phone ? 22 : 30) : phone ? (big ? 36 : 24) : big ? 62 : 40;
    const thread = kind === "list" ? (phone ? 8 : 18) : phone ? 22 : 30;
    return {
      alignItems: "center", background: state === "waiting" ? C.card : C.red, border: state === "waiting" ? `1.5px dashed ${C.tag}` : "none", borderRadius: "5px", color: C.cream, display: "flex", height: Math.round(w * 1.3), justifyContent: "center", position: "relative", transformOrigin: "50% -20px", width: w, zIndex: big ? 1 : 0,
      boxShadow: big ? `0 0 0 3px ${C.yellow},0 0 26px 12px rgba(255,205,90,.75)` : state === "waiting" ? "none" : "0 4px 7px rgba(58,16,8,.3)",
      fontSize: Math.round(w * 0.56), fontWeight: 700,
      "&::before": { background: C.tag, bottom: "100%", content: '""', height: thread, left: "50%", position: "absolute", width: "1.5px" },
      "&::after": { background: C.woodPale, borderRadius: "2px", content: '""', height: 10, left: "50%", ml: "-4px", position: "absolute", top: -4, width: 8 },
      "& svg": { width: "72%" },
    };
  },
  caption: (phone: boolean) => ({ bgcolor: C.card, borderRadius: "999px", bottom: 4, boxShadow: "0 2px 6px rgba(58,16,8,.2)", color: C.redDeep, fontSize: phone ? 11 : 13, left: "50%", lineHeight: 1.7, m: 0, position: "absolute", px: 1.5, transform: "translateX(-50%)", whiteSpace: "nowrap" }),
  rail: (phone: boolean) => ({ alignItems: "center", display: "flex", gap: 1.5, height: phone ? 36 : 40, justifyContent: "center", px: phone ? 1.5 : 2 }),
  tiles: (total: number) => ({ background: "#8A4A2E", borderRadius: "6px", display: "flex", flex: "0 1 420px", gap: total > 20 ? "1px" : "3px", minWidth: 0, p: "3px" }),
  tile: (on: boolean, phone: boolean) => ({ background: on ? TILE : "#EFE0C6", borderRadius: "2px", flex: "1 1 0", height: phone ? 28 : 32, minWidth: 0 }),
  // Both players keep a light page at night, so one dark ink.
  // Its own paper chip: readable on a light or a night ground alike.
  count: { bgcolor: C.paper, borderRadius: "999px", color: C.redDeep, flex: "none", px: 1, fontSize: 14, fontVariantNumeric: "tabular-nums" },
  ground: (eve: boolean, phone: boolean) => ({
    background: `${url("bx-floor")} center ${phone ? "top / auto 40px" : "bottom / 1440px 72px"} repeat-x`, height: phone ? 14 : 96, position: "relative", ...shade(eve),
    "& img": { bottom: 4, position: "absolute" },
  }),
};

/* ---------- leaving the sign-in screen ---------- */
export const sanLeave = (eve: boolean) => ({
  root: { inset: 0, overflow: "hidden", pointerEvents: "none", position: "fixed" },
  leaf: { background: `${url("leaf")} center / 100% 100%, ${C.red}`, bottom: 0, position: "absolute", top: 0, width: "50.2%", ...(eve ? { filter: "brightness(.82)" } : null) },
  words: { bgcolor: C.maroon, border: "4px solid", borderColor: C.redDark, borderRadius: "8px", color: C.cream, left: "50%", maxWidth: "calc(100% - 32px)", position: "absolute", px: 3, py: 1.5, textAlign: "center", top: "42%", transform: "translateX(-50%)", width: "max-content", "& h2": { fontSize: 32 } },
});

export const sanSvgWord = { fontWeight: 700, textAnchor: "middle" } as const;
