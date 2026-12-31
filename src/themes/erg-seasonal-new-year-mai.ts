/* Tết, day 2 "Cành mai nở": every colour and size of the theme (approved demo docs/design/tet-tay/mai.*). */
import type { ChromeLook, ChromeSx, ThemeSwatch } from "@/components/seasonal/new-year/types";
import type { NoelTime } from "@/domain/seasonal/noel-season";

export const MAI_ASSETS = `${import.meta.env.BASE_URL}seasonal/new-year/mai/`;
export const maiUrl = (name: string) => `${MAI_ASSETS}${name}.webp`;
const url = (name: string) => `url(${maiUrl(name)})`;
// The owner's sample sets the greeting in the app's own bold type, so the brush face (title.woff2) is no longer loaded and the greeting falls back to it.
export const maiFontFace = {} as const;

export const maiArt = {
  red: "#A8322A", redDeep: "#7E211D", redHi: "#C24A36", redEve: "#6E201B", cream: "#FFF3E0", paper: "#FFFDF9", sheet: "#FDF7EE", tan: "#FBE3D0",
  gold: "#FFE594", brown: "#4A2C20", muted: "#7A5A49", line: "#EADBC8", chip: "#F6E3DA",
  wine: "#5A3631", wineDeep: "#4A2A26", wineText: "#FFF0DC", wineMuted: "#E8CDB6", wineLine: "#7C5046",
} as const;
const C = maiArt;

const still = "@media (prefers-reduced-motion: reduce)";
export { still as maiStill };

/* ---------- icons: one drawing, the states only swap three colours ---------- */
const lic = (line: string, tang: string, wash: string) => ({ "--lic-line": line, "--lic-tang": tang, "--lic-wash": wash });
const licDay = lic(C.brown, "#B9780A", "rgba(244,184,46,.34)");
const licOn = lic(C.cream, "#FFD452", "rgba(255,212,82,.26)");
const licNight = lic(C.wineText, "#FFCF4A", "rgba(255,207,74,.22)");
export const maiIconSx = {
  overflow: "visible",
  "& path": { stroke: "none" },
  "& .ln": { fill: "var(--lic-line, currentColor)" },
  "& .a, & .t": { fill: "var(--lic-tang, currentColor)" },
  "& .w": { fill: "var(--lic-wash, transparent)" },
} as const;

/* ---------- the flower atlas: 5 columns by 3 rows ---------- */
export const MAI_CELL = { bud: 8, bigBud: 9, leaf: 10, petal: 12 } as const;
/** A square cell of sprites.webp; position and size are the caller's. */
export const maiSprite = (cell: number) => ({
  aspectRatio: "1", backgroundImage: url("sprites"), backgroundPosition: `${(cell % 5) * 25}% ${Math.floor(cell / 5) * 50}%`, backgroundSize: "500% 300%", display: "block", pointerEvents: "none", position: "absolute",
}) as const;

/* ---------- menus ---------- */
const hover = (styles: object) => ({ "@media (hover: hover)": { "&:hover": styles } });
const DAY = { side: C.sheet, text: C.brown, muted: C.muted, line: C.line } as const;
const NIGHT = { side: C.wine, text: C.wineText, muted: C.wineMuted, line: C.wineLine } as const;
/* Staff rows and dock buttons under the pointer or the keyboard: a fuller fill and the drawing changes ink, so it
   reads apart from both rest and the solid red of the open page. No border on the tabs. */
const staffPoint = (eve: boolean) => ({
  backgroundColor: eve ? "rgba(255,221,150,.24)" : "#F0D2C0",
  color: eve ? C.gold : C.redDeep,
  ...(eve ? lic(C.gold, "#FFD452", "rgba(255,212,82,.3)") : lic(C.redDeep, "#8A5600", "rgba(244,184,46,.45)")),
  "& .MuiTypography-root": { color: "inherit" },
});
const staffRing = (eve: boolean) => ({ outline: `2px solid ${eve ? "#FFDD7A" : C.redDeep}`, outlineOffset: "-2px" });

const flowerMark = { ...maiSprite(0), content: '""', height: 32, marginTop: "-16px", right: 4, top: "50%", width: 32 };

function side(time: NoelTime, staff: boolean): ChromeLook["sidebarSx"] {
  const eve = time === "evening";
  const tone = eve ? NIGHT : DAY;
  const active = {
    background: C.red, color: C.cream, position: "relative", ...licOn,
    boxShadow: eve ? "inset 0 0 0 1px rgba(255,221,122,.7),0 4px 14px rgba(20,4,2,.45)" : "0 4px 12px rgba(126,33,29,.35)",
    "& .MuiTypography-root": { color: C.cream },
    ...hover({ background: C.red }),
  };
  const glow = eve ? `radial-gradient(110% 46% at 30% 92%,rgba(255,178,84,${staff ? ".09" : ".2"}),transparent 70%)` : "radial-gradient(120% 50% at 80% 40%,rgba(255,255,255,.55),transparent 70%)";
  return {
    background: `${glow},${tone.side}`, borderColor: tone.line, color: tone.text, ...(eve ? licNight : licDay),
    ...(eve && staff ? { boxShadow: "inset 0 0 0 1px rgba(255,214,140,.18),0 10px 28px rgba(60,20,10,.28)" } : null),
    "& .MuiTypography-root": { color: tone.text },
    "& .MuiListItemButton-root:not([aria-current])": { color: tone.text, "& .MuiTypography-root": { color: "inherit" }, ...hover(staff ? staffPoint(eve) : { backgroundColor: eve ? "rgba(255,221,150,.12)" : C.chip, color: tone.text }) },
    "& [aria-current='page']": active,
    "& hr": { borderColor: tone.line },
    // Rows stay above the old trunk that climbs the left edge.
    "& .MuiListItemButton-root, & .erg-nav-bottom, & .noel-account": { position: "relative", zIndex: 3 },
    ...(staff
      ? {
          "& .MuiListItemButton-root:not([aria-current]).Mui-focusVisible": { ...staffPoint(eve), ...staffRing(eve) },
          // A dark ring is lost on the solid red of the open page: gold at any hour.
          "& [aria-current='page'].Mui-focusVisible": staffRing(true),
          "& .erg-nav-bottom .MuiIconButton-root.Mui-focusVisible": staffRing(eve),
          "& .erg-nav-bottom .MuiIconButton-root:hover": staffPoint(eve),
          "& [aria-current='page']:not([aria-label])::after": flowerMark,
          // A count on the open page's row sits beside the flower, not under it.
          "& nav [aria-current='page']": { paddingRight: "40px" },
          "& nav > div > div.MuiTypography-root": { backgroundImage: url("side-spray"), backgroundPosition: "0 -7px", backgroundRepeat: "no-repeat", backgroundSize: "232px auto", color: tone.muted, paddingLeft: "26px", paddingTop: "12px" },
          "& .erg-brand-tile": { background: C.sheet, color: C.red },
          // The brand header sits on the red lacquer drawn by Top.
          "& [aria-label^='Không gian làm việc'] .MuiTypography-root, & [aria-label^='Không gian làm việc'] > .MuiSvgIcon-root": { color: C.cream },
          "& [aria-label^='Không gian làm việc']": { position: "relative", zIndex: 3 },
          // The red cap is taller than the brand block: the first row starts under it.
          "& nav": { paddingTop: "18px" },
          "& .erg-nav-badge": { backgroundColor: eve ? C.chip : C.red, color: eve ? C.redDeep : C.cream },
          "& .erg-nav-bottom [aria-label='Tìm kiếm']": eve
            ? { backgroundColor: "rgba(32,10,8,.34)", borderColor: "#94665A", color: tone.text, "& .MuiTypography-root": { borderColor: "#94665A" } }
            : { backgroundColor: C.paper, borderColor: tone.line },
          "& .erg-nav-bottom > div.MuiBox-root": { backgroundColor: eve ? "rgba(255,230,190,.07)" : C.paper, "& .MuiTypography-root + .MuiTypography-root": { color: tone.muted } },
          "& .erg-nav-bottom .MuiIconButton-root": { color: tone.text },
          "& .erg-nav-bottom .MuiAvatar-root": { backgroundColor: C.chip, color: C.redDeep },
        }
      : {
          "& nav > .MuiTypography-root, & > div .MuiTypography-root.MuiTypography-caption": { color: tone.muted },
          "& nav > .MuiTypography-root": { backgroundImage: url("side-spray"), backgroundPosition: "-8px -7px", backgroundRepeat: "no-repeat", backgroundSize: "200px auto", color: tone.muted },
          // The cap covers the first block: the workspace switcher when there is one, else the brand.
          "& .mai-head + div, & .noel-switcher": { position: "relative", zIndex: 3 },
          "& .mai-head + div .MuiTypography-root, & .mai-head + div .MuiIconButton-root, & .noel-switcher .MuiTypography-root, & .noel-switcher .MuiSvgIcon-root": { color: C.cream },
          // With a switcher the header is two blocks tall: only the old trunk at the edge climbs past it.
          "& .noel-switcher ~ .mai-trunk": { clipPath: "polygon(0 0, 26px 0, 26px 104px, 100% 104px, 100% 100%, 0 100%)" },
          // No switcher: the bell sits on the red cap (and a switcher hands it back to the paper).
          "& > .mai-head + div .MuiIconButton-root": { color: C.cream, ...licOn },
          "& > .noel-switcher ~ .mai-head + div .MuiIconButton-root": { color: tone.text, ...(eve ? licNight : licDay) },
          // Cream words: the switcher keeps the lacquer under the pointer and while its list is open.
          "& .noel-switcher button": { borderColor: "rgba(255,243,224,.45)", "&[aria-expanded='true']": { backgroundColor: "rgba(255,243,224,.16)" }, ...hover({ backgroundColor: "rgba(255,243,224,.16)", borderColor: "rgba(255,243,224,.45)" }) },
          "& .noel-switcher ~ .mai-head + div .MuiTypography-root, & .noel-switcher ~ .mai-head + div .MuiIconButton-root": { color: tone.text },
          "& [data-design='sidebar-profile']": { backgroundColor: eve ? C.wineDeep : C.paper, borderColor: tone.line, position: "relative", zIndex: 3, "& .MuiTypography-root": { color: tone.text } },
          "& .noel-account": { borderColor: tone.line, "& .MuiTypography-root": { color: tone.muted }, "& .MuiIconButton-root": { color: tone.text } },
          "& > div .MuiIconButton-root": { color: tone.text },
          "& [aria-current='page']::after": flowerMark,
          // (Not the bare selector: that key carries the active look above.)
          "& [aria-current='page'][aria-current]": { paddingRight: "40px" },
        }),
  };
}

/* The function sheet is white at any hour and draws no tile: the day's inks, never the light ones. */
const tiles = (): ChromeLook["tileSx"] => ({
  icon: { color: C.redDeep, ...licDay },
  badge: { bgcolor: C.red, color: C.cream },
});
/* ---------- the phone menu "Tất cả chức năng": red head, light cards (owner picked demo B, 31/12/2026) ---------- */
function menu(time: NoelTime): ChromeSx {
  const eve = time === "evening";
  const k = eve
    ? { sheet: "#2E1C1B", title: "#FFD98F", card: "#F6E6D6", edge: "#C9A88C", field: "#F6E6D6", track: "#E6D0B9", off: "#4A342A", on: C.redDeep, out: "#F6E6D6", outInk: "#9B1C12" }
    : { sheet: "#FBF1E4", title: C.redDeep, card: "#FFFFFF", edge: "#DFC7AC", field: "#FFFFFF", track: "#F3E5D2", off: "#573F33", on: C.red, out: "#FFFFFF", outInk: "#B42318" };
  const label = "#2B1A14";
  const headSoft = "#FFE3D0";
  const head = { background: `linear-gradient(135deg, #9B2F27, ${C.redDeep})` };
  const part = (name: string) => `& [data-erg-sheet='${name}']`;
  return {
    backgroundColor: k.sheet,
    borderColor: k.edge,
    [`${part("head")}, & > :not(.MuiDialogContent-root):not(.MuiDialogActions-root):not([data-erg-sheet]):not(hr)`]: head,
    [`${part("body")}, & .MuiDialogContent-root`]: { backgroundColor: k.sheet, borderColor: k.edge },
    // The dialog's own head: its title and the rule under it.
    "& .MuiDialogTitle-root": { color: "#FFFFFF" },
    "& hr": { borderColor: k.edge },
    [part("handle")]: { backgroundColor: headSoft, opacity: 0.8 },
    // Who is signed in: on the head; inside the body (admin) it takes the red with it.
    [`${part("body")} [data-erg-sheet='identity'], & .MuiDialogContent-root [data-erg-sheet='identity']`]: { ...head, borderRadius: "14px", padding: "12px" },
    [`${part("identity")} h2`]: { color: "#FFFFFF" },
    [`${part("identity")} .MuiTypography-caption`]: { color: headSoft },
    [part("badge")]: { backgroundColor: headSoft, color: C.redDeep },
    [`${part("title")}, ${part("empty")}`]: { color: k.title },
    [part("card")]: { backgroundColor: k.card, borderColor: k.edge, "& > *": { borderColor: k.edge }, "& .MuiTypography-root": { color: label }, "& > .MuiSvgIcon-root, & > button > .MuiSvgIcon-root": { color: C.redDeep } },
    "& .MuiOutlinedInput-root": {
      backgroundColor: k.field,
      "& input, & .MuiSvgIcon-root": { color: label },
      "& input::placeholder": { color: "#6E5647", opacity: 1 },
      "& fieldset": { borderColor: k.edge },
      "&.Mui-focused fieldset": { borderColor: k.title },
    },
    "& [role='group']": {
      backgroundColor: k.track,
      "& button": { backgroundColor: "transparent", color: k.off },
      "& button[aria-pressed='true']": { backgroundColor: k.on, color: "#FFFFFF" },
    },
    "& button[aria-label='Đóng']": { backgroundColor: "#FFF1DC", borderColor: k.edge, color: C.redDeep },
    [part("signout")]: { backgroundColor: k.out, borderColor: k.edge, color: k.outInk },
    // Feedback: keyboard focus draws a ring, pointer and finger darken what they are on.
    "& button:focus-visible": { outline: `2px solid ${C.red}`, outlineOffset: "-2px" },
    "& button[aria-label='Đóng']:focus-visible": { outline: "2px solid #FFD98F", outlineOffset: "2px" },
    // A pressed segment is red itself: its ring is the light one.
    "& [role='group'] button[aria-pressed='true']:focus-visible": { outline: "2px solid #FFD98F" },
    "& button:active": { filter: "brightness(.9)" },
    "@media (hover: hover)": {
      [`${part("card")} > button:hover, ${part("card")} > a:hover`]: { backgroundColor: "rgba(126,33,29,.1)" },
      "& [role='group'] button[aria-pressed='false']:hover": { backgroundColor: "rgba(126,33,29,.12)" },
      [`& button[aria-label='Đóng']:hover`]: { backgroundColor: "#FFDCC2" },
      [`${part("signout")}:hover`]: { backgroundColor: "#FFDCD5", borderColor: k.outInk },
    },
  };
}

const activeDock = (ring: boolean) => ({ bgcolor: C.red, color: C.cream, ...licOn, ...(ring ? { boxShadow: "inset 0 0 0 1px rgba(255,221,122,.7)" } : null), "& .MuiTypography-root": { color: C.cream }, ...hover({ bgcolor: C.redDeep }) });
const avatar = { "& .erg-dock-avatar": { bgcolor: C.chip, color: C.redDeep } };

/* ---------- the staff page behind the cards: warm paper, a step deeper at night (owner's pick, 30/12/2026) ---------- */
const paper = (eve: boolean) => (eve ? "#EFDCCB" : "#FBF1E4");

// A toggle standing by itself on the page: segments of a grey track (data-erg-track) keep their own look.
const PLAIN_TOGGLE = "& [data-erg-page='main'] .MuiToggleButton-root:not(.Mui-disabled):not([data-erg-track] *)";

function page(time: NoelTime): ChromeSx {
  const eve = time === "evening";
  const ground = paper(eve);
  const edge = eve ? "#D3B69B" : "#DFC7AC";
  const under = { backgroundColor: eve ? "#E2C7AE" : "#F0DEC7" };
  return {
    bgcolor: ground,
    // The greys of the light scheme are too faint on paper: the same roles, warmer and darker.
    "--erg-color-surfaceSubtle": ground,
    "--erg-color-surfaceMuted": "#F8EEE0",
    "--erg-color-border": edge,
    "--erg-color-divider": edge,
    "--erg-color-track": eve ? "#E6D0B9" : "#F3E5D2",
    "--erg-color-textMuted": "#573F33",
    "--erg-color-textSoft": "#6E5647",
    "--erg-color-success": "#12692F",
    // The shell's own two only: pages have main and header elements of their own.
    "& [data-erg-page='main'], & [data-erg-page='header']": { backgroundColor: ground },
    // Icons and outlined buttons that sit on the paper get a white seat; the sidebar is left as it is.
    "& [data-erg-page='header'] .MuiIconButton-root": { backgroundColor: "#FFFDFA", border: `1px solid ${edge}` },
    // Not the wish button, which sits on the banner's lacquer.
    "& main .MuiButton-outlined:not(.erg-on-art):not(.Mui-disabled)": { backgroundColor: "#FFFDFA" },
    // The header's search seat: its grey is faint even on white.
    "& [data-erg-search]": { backgroundColor: "#FFFDFA", borderColor: edge, "& span": { color: "#573F33" } },
    // Blue words straight on the paper (not on a white card) need a deeper ink; filled buttons keep theirs.
    "& [data-erg-page='main'] :is(.MuiButton-text.MuiButton-colorPrimary, .MuiLink-root):not(.Mui-disabled):not(:disabled):not(.MuiPaper-root *)": { color: "#0058B0" },
    [`${PLAIN_TOGGLE}.Mui-selected`]: { color: "#004F9E" },
    [`${PLAIN_TOGGLE}:not(.Mui-selected)`]: { color: "#573F33", backgroundColor: "#FFFDFA", borderColor: edge },
    "@media (hover: hover)": {
      "& [data-erg-page='header'] .MuiIconButton-root:hover, & main .MuiIconButton-root:hover, & main .MuiButton-outlined:not(.erg-on-art):not(.Mui-disabled):hover, & main .MuiButton-text:not(.Mui-disabled):hover": under,
    },
  };
}

export const maiStaffLook = (time: NoelTime): Omit<ChromeLook, "Top" | "Foot"> => ({
  pageSx: page(time),
  pageText: { error: "#B42318", ground: paper(time === "evening"), secondary: "#573F33" },
  sidebarSx: side(time, true),
  dockSx: {
    ...(time === "evening"
      ? { bgcolor: C.wine, borderColor: C.wineLine, boxShadow: "0 10px 28px rgba(60,20,10,.35)", ...licNight, "& > button": { color: C.wineText }, "& > button[data-selected]": activeDock(true), ...avatar }
      : { ...licDay, "& > button": { color: C.brown }, "& > button[data-selected]": activeDock(false), ...avatar }),
    "@media (hover: hover)": { "& > button:not([data-selected]):hover": staffPoint(time === "evening") },
    "& > button:not([data-selected]):focus-visible": { ...staffPoint(time === "evening"), ...staffRing(time === "evening") },
    "& > button[data-selected]:focus-visible": staffRing(true),
  },
  tileSx: tiles(),
  menuSx: menu(time),
});

/** The student dock stays white in the evening, as approved. It is wrapped by a box, hence "nav". */
export const maiStudentLook = (time: NoelTime): Omit<ChromeLook, "Top" | "Foot"> => ({
  sidebarSx: side(time, false),
  dockSx: { ...licDay, "& nav > button[data-selected]": activeDock(false), ...avatar },
  tileSx: tiles(),
});

const swatch = (page: string, surface: string, border: string, text: string, textMuted: string): ThemeSwatch => ({
  color: { surfaceSubtle: page, surface, border, primary: C.red, text, textMuted, success: "#2F7D46", danger: "#D92D20" },
});
export const maiSwatches: Record<NoelTime, ThemeSwatch> = {
  day: swatch(C.sheet, "#FFFFFF", C.line, C.brown, C.muted),
  evening: swatch(C.wineDeep, C.wine, C.wineLine, C.wineText, C.wineMuted),
};

/** Art of the sidebar. The trunk picture is cut in two so it reaches both ends of any height. */
export const maiSidebar = {
  head: { borderTopLeftRadius: "inherit", borderTopRightRadius: "inherit", background: `radial-gradient(70% 130% at 85% 0,${C.redHi},transparent 70%),linear-gradient(150deg,${C.red},${C.redDeep})`, height: 74, left: 0, pointerEvents: "none", position: "absolute", right: 0 },
  /* no `top`: it stays where the brand block is, under a workspace switcher too; the margin eats the card padding */
  headStudent: { marginTop: "-14px" },
  trunk: { inset: 0, overflow: "hidden", pointerEvents: "none", position: "absolute", zIndex: 2 },
  /* `top` > 0 where the header text ends lower than the demo brand (student) */
  top: (width: number, top: number) => ({ height: "55%", left: 0, objectFit: "cover", objectPosition: "0 0", position: "absolute", top, width }),
  /* The menu scrolls right down to here: only the old trunk at the edge stays, no petals over the rows.
     The student keeps pot and petals where the spacer under the menu has room for them. */
  foot: (width: number, student: boolean) => ({
    bottom: 0, height: "45%", left: 0, objectFit: "cover", objectPosition: "0 100%", position: "absolute", width,
    ...(student ? { "@media (max-height:820px)": { clipPath: "inset(0 calc(100% - 22px) 115px 0)" } } : { clipPath: "inset(0 calc(100% - 22px) 0 0)" }),
  }),
} as const;

/* ---------- banners ---------- */
const phoneUp = "@media (max-width:1199.95px)";
const art = (ratio: string, width: number, copy: number, free: number) => ({
  aspectRatio: ratio, pointerEvents: "none", position: "absolute", right: 0, top: "50%", transform: "translateY(-50%)", width: `min(${width}px, calc((100% - ${copy}px) / ${free}))`,
}) as const;
/* Desktop student art: its width, never past the banner; margins and padding in % follow the banner's width. */
const artWidth = "min(100%, 1136px, (100% - 330px) / 0.6)";
const ofArt = (px: number) => `calc(${artWidth} * ${(px / 1136).toFixed(4)})`;
const lacquer = (name: string, eve: boolean) => ({ backgroundColor: eve ? C.redEve : C.red, backgroundImage: url(name), backgroundPosition: "right center", backgroundSize: "cover" }) as const;

export const maiStudent = (eve: boolean, phone: boolean) => ({
  root: { ...lacquer(`student-bg-${eve ? "eve" : "day"}${phone ? "-ph" : ""}`, eve), borderRadius: "14px", color: C.cream, flexShrink: 0, minHeight: phone ? 0 : 262, position: "relative" },
  // The branch comes over from the sidebar and rises out of the frame: nothing here is clipped.
  art: { aspectRatio: phone ? "343 / 251" : "1136 / 262", pointerEvents: "none", position: "absolute", right: 0, top: 0, width: phone ? "100%" : `calc(${artWidth})` },
  picture: phone
    ? { height: `${(275 / 251) * 100}%`, left: `${(-16 / 343) * 100}%`, maxWidth: "none", position: "absolute", top: `${(-24 / 251) * 100}%`, width: `${(367 / 343) * 100}%` }
    : { height: `${(338 / 262) * 100}%`, left: `${(420 / 1136) * 100}%`, maxWidth: "none", position: "absolute", top: `${(-76 / 262) * 100}%`, width: `${(732 / 1136) * 100}%` },
  reach: { height: 0, left: "-28px", marginTop: ofArt(-76), paddingBottom: ofArt(338), pointerEvents: "none", position: "absolute", right: ofArt(716), top: 0 },
  reachImage: { height: "100%", left: 0, position: "absolute", top: 0, width: "100%" },
  glow: eve ? { filter: "drop-shadow(0 0 14px rgba(255,190,84,.7))" } : {},
  copy: (phone
    ? { display: "flex", flexDirection: "column", p: "0 14px 12px", position: "relative" }
    : { maxWidth: 420, minWidth: 330, p: "22px 16px 16px 28px", position: "relative", width: "37%" }) as ChromeSx,
  spacer: { pt: "33%" },
  greeting: { color: C.gold, fontSize: phone ? 19 : 26, ...(phone ? { "& .tg": { display: "block" }, m: "0 0 2px" } : { [phoneUp]: { fontSize: 23 } }) },
  title: { fontSize: phone ? 18 : 24, fontWeight: 700, lineHeight: 1.3, m: 0, mt: phone ? 0 : 1, overflowWrap: "anywhere" },
  line: { fontSize: 14, lineHeight: 1.5, m: 0 },
  detail: { color: C.tan, fontSize: phone ? 12 : 13, lineHeight: 1.5, m: 0, mt: phone ? "4px" : 1, overflowWrap: "anywhere" },
} as const);

/* The banner grows instead of clipping a long line, and the flowers give the words their column: the art is at most
   as wide as what the column leaves (they crossed at 1280px). */
export const maiStaff = (eve: boolean, phone: boolean) => ({
  root: { ...lacquer(`staff-bg-${eve ? "eve" : "day"}${phone ? "-ph" : ""}`, eve), borderRadius: "14px", color: C.cream, flexShrink: 0, minHeight: phone ? 132 : 184, overflow: "hidden", position: "relative" },
  art: phone
    ? { aspectRatio: "343 / 132", height: 132, pointerEvents: "none", position: "absolute", right: 0, top: 0 }
    : { ...art("1108 / 184", 1108, 370, 0.45), width: "min(1108px, calc((100% - 370px) / 0.45), calc((100% - 460px) / 0.54))" },
  copy: (phone
    ? { p: "6px 0 8px 14px", position: "relative", width: "66%" }
    : { p: "5px 0 0 28px", position: "relative", width: "46%", minWidth: 370, "@media (min-width:1101px)": { pt: "22px" } }) as ChromeSx,
  greeting: { color: C.gold, fontSize: phone ? 18 : 24, lineHeight: 1.26, ...(phone ? null : { "@media (min-width:1101px)": { whiteSpace: "nowrap" } }) },
  sub: { fontSize: 14, m: 0 },
  wish: { bgcolor: "rgba(80,10,8,.25)", border: "1px solid #FFE9C8", borderRadius: "10px", color: C.cream, fontWeight: 700, minHeight: 44, mt: phone ? "4px" : "10px", px: 2.25, "&:hover": { bgcolor: "rgba(80,10,8,.45)", borderColor: C.gold }, "&.Mui-focusVisible": { outline: "3px solid #FFDD7A", outlineOffset: "2px" } },
} as const);

export const maiHalo = "radial-gradient(closest-side,rgba(70,6,8,.72) 32%,transparent)";

/* ---------- sign-in scene ---------- */
const tall = "@media (min-height:880px)";
export const maiLogin = (eve: boolean, phone: boolean) => ({
  root: { ...lacquer(`login-bg-${eve ? "eve" : "day"}${phone ? "-ph" : ""}`, eve), backgroundPosition: "center", inset: 0, overflow: "hidden", position: "absolute" },
  full: { inset: 0, position: "absolute" },
  left: { bottom: 0, left: 0, position: "absolute", top: 0, width: "min(max(100%, 130vh), 176vh)" },
  right: { bottom: 0, position: "absolute", right: 0, top: 0, width: "min(max(100%, 130vh), 176vh)" },
  // Both lines must end above the 92px the wall leaves over the card; only a tall window has room for the large greeting.
  hello: { color: C.cream, left: 0, position: "absolute", px: 2, right: 0, textAlign: "center", top: phone ? 6 : 4, zIndex: 1, ...(phone ? null : { [tall]: { top: 30 } }) },
  greeting: { color: C.gold, fontSize: phone ? 19 : 26, lineHeight: phone ? 1.15 : 1.3, m: "0 auto", maxWidth: phone ? 300 : "none", ...(phone ? null : { [tall]: { fontSize: 34, maxWidth: 420 } }) },
  sub: { fontSize: 16, lineHeight: 1.3, m: 0, [tall]: { mt: "4px" } },
} as const);

/* ---------- signing in: petals sweep across ---------- */
export const maiLeave = {
  root: { inset: 0, overflow: "hidden", pointerEvents: "none", position: "fixed" },
  words: { alignContent: "center", color: C.gold, display: "grid", height: "100%", justifyItems: "center", px: 2, textAlign: "center" },
  greeting: { bgcolor: C.red, borderRadius: "14px", fontSize: 26, px: 3, py: 1 },
} as const;

/* ---------- popup: one five-petal blossom ---------- */
export const maiPopup = (eve: boolean, wide: boolean) => {
  const card = eve ? "radial-gradient(60% 90% at 24% 46%,rgba(255,178,84,.34),transparent 70%),linear-gradient(130deg,#6A2F30,#431C1F)" : `radial-gradient(70% 90% at 100% 0,#C04634,transparent 70%),linear-gradient(130deg,#AC352C,#781F1B)`;
  const flower = wide ? "390px" : "min(320px, 88vw, calc(100vh - 236px))";
  return ({
    "& .tet-scrim": { bgcolor: "rgba(40,16,12,.62)" },
    "& [data-tet-card]": { width: wide ? 680 : 340 },
    "& .mt-card": { alignItems: "center", color: C.cream, display: "flex", flexDirection: wide ? "row" : "column", position: "relative", ...(wide ? { background: card, borderRadius: "20px", boxShadow: eve ? "inset 0 0 0 1px rgba(255,214,140,.28),0 22px 50px rgba(20,4,2,.55)" : "0 22px 50px rgba(30,4,2,.4)", minHeight: 400 } : null) },
    "& .mt-flower": { flex: "none", height: flower, m: wide ? "0 -20px 0 -26px" : "0 0 -52px", pointerEvents: "none", position: "relative", width: flower, zIndex: 2 },
    "& .mt-flower > img": { height: "92%", left: "4%", position: "absolute", top: "3%", width: "92%" },
    "& .mt-flower > .mt-back": { height: "116%", left: "-8%", top: "-8%", width: "116%" },
    "& .mt-flower > .mt-bud": { height: "62%", left: "25%", opacity: 0, objectFit: "contain", top: "18%", width: "50%" },
    ...(eve ? { "& .mt-petal": { filter: "drop-shadow(0 0 14px rgba(255,190,84,.55))" } } : null),
    "& .mt-tag": wide
      ? { flex: 1, minWidth: 0, p: "24px 34px 24px 24px" }
      : { background: card, borderRadius: "20px", boxShadow: "0 22px 50px rgba(30,4,2,.4)", p: "60px 20px 18px", position: "relative", textAlign: "center", width: "100%", zIndex: 1 },
    "& h2": { color: C.gold, fontSize: wide ? 30 : 21, fontWeight: 700, lineHeight: 1.28, m: 0, overflowWrap: "anywhere" },
    "& p": { fontSize: 15, lineHeight: 1.5, m: wide ? "10px 0 22px" : "8px auto 14px", maxWidth: 300 },
    "& .tet-close .MuiTouchRipple-root": { display: "none" },
    "& .tet-close": { bgcolor: C.cream, borderRadius: "10px", color: C.redDeep, fontWeight: 700, px: 3.5, "&:hover": { bgcolor: C.paper }, "&.Mui-focusVisible": { outline: `3px solid ${C.gold}`, outlineOffset: "2px" } },
  }) as ChromeSx;
};

/* ---------- homework player ---------- */
export const maiQuiz = {
  band: (eve: boolean) => ({ ...lacquer(`staff-bg-${eve ? "eve" : "day"}`, eve), borderRadius: "14px", color: C.cream, flexShrink: 0, overflow: "hidden", position: "relative", width: "100%" }),
  say: { color: C.gold, fontWeight: 700, left: 0, lineHeight: 1.35, m: 0, position: "absolute", zIndex: 1, "& b": { color: C.gold } },
  sayWelcome: (phone: boolean) => ({ fontSize: phone ? 18 : 24, maxWidth: "48%", pl: phone ? 2 : 4, top: "34%" }),
  sayArrival: (phone: boolean) => ({ fontSize: phone ? 13 : 16, left: phone ? 12 : 18, maxWidth: phone ? 96 : "30%", top: phone ? 10 : 14 }),
  sayList: (phone: boolean) => ({ fontSize: phone ? 13 : 17, left: phone ? 12 : 22, color: "inherit", top: "50%", transform: "translateY(-50%)", whiteSpace: "nowrap", "& b": { color: C.gold, fontSize: phone ? 22 : 28 } }),
  eight: (phone: boolean, width: string) => ({ aspectRatio: "9 / 1", bottom: phone ? "6%" : "12%", position: "absolute", right: "1%", width }),
  rail: (phone: boolean) => ({ alignItems: "center", bgcolor: C.red, borderRadius: phone ? 0 : "10px", display: "flex", gap: 1.5, height: phone ? 44 : 40, m: phone ? 0 : "8px auto 0", maxWidth: 720, px: phone ? 1.25 : 2, width: "100%" }),
  track: { alignSelf: "stretch", backgroundImage: url("rail"), backgroundPosition: "center", backgroundRepeat: "no-repeat", backgroundSize: "100% 100%", flex: 1, minWidth: 0, position: "relative" },
  count: { color: C.gold, flex: "none", fontSize: 14, "@media (max-width:767.95px)": { fontSize: 19 }, fontVariantNumeric: "tabular-nums", fontWeight: 700 },
  ground: { backgroundImage: url("corner"), backgroundPosition: "right bottom", backgroundRepeat: "no-repeat", backgroundSize: "auto 100%", flexShrink: 0, height: 64, pointerEvents: "none" },
} as const;
