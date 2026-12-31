/* Tết on the staff side: the page behind the cards, and the sidebar, dock and menu together. */
import type { ChromeLook, ChromeSx } from "@/components/seasonal/new-year/types";
import type { NoelTime } from "@/domain/seasonal/noel-season";
import { activeDock, avatar, licDay, licNight, maiArt as C, maiTileSx, side, staffPoint, staffRing } from "@/themes/erg-seasonal-new-year-mai";
import { maiMenu } from "@/themes/erg-seasonal-new-year-mai-menu";

/* ---------- the staff page behind the cards: warm paper, a step deeper at night (owner's pick, 30/12/2026) ---------- */
/* Words on the paper: the light scheme's grey is too faint there. */
const ink = "#573F33";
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
    "--erg-color-textMuted": ink,
    "--erg-color-textSoft": "#6E5647",
    "--erg-color-success": "#12692F",
    // The shell's own two only: pages have main and header elements of their own.
    "& [data-erg-page='main'], & [data-erg-page='header']": { backgroundColor: ground },
    // Icons and outlined buttons that sit on the paper get a white seat; the sidebar is left as it is.
    "& [data-erg-page='header'] .MuiIconButton-root": { backgroundColor: "#FFFDFA", border: `1px solid ${edge}` },
    // Not the wish button, which sits on the banner's lacquer.
    "& main .MuiButton-outlined:not(.erg-on-art):not(.Mui-disabled)": { backgroundColor: "#FFFDFA" },
    // The header's search seat: its grey is faint even on white.
    "& [data-erg-search]": { backgroundColor: "#FFFDFA", borderColor: edge, "& span": { color: ink } },
    // Blue words straight on the paper (not on a white card) need a deeper ink; filled buttons keep theirs.
    "& [data-erg-page='main'] :is(.MuiButton-text.MuiButton-colorPrimary, .MuiLink-root):not(.Mui-disabled):not(:disabled):not(.MuiPaper-root *)": { color: "#0058B0" },
    [`${PLAIN_TOGGLE}.Mui-selected`]: { color: "#004F9E" },
    [`${PLAIN_TOGGLE}:not(.Mui-selected)`]: { color: ink, backgroundColor: "#FFFDFA", borderColor: edge },
    "@media (hover: hover)": {
      "& [data-erg-page='header'] .MuiIconButton-root:hover, & main .MuiIconButton-root:hover, & main .MuiButton-outlined:not(.erg-on-art):not(.Mui-disabled):hover, & main .MuiButton-text:not(.Mui-disabled):hover": under,
    },
  };
}

export const maiStaffLook = (time: NoelTime): Omit<ChromeLook, "Top" | "Foot"> => {
  const eve = time === "evening";
  return {
    pageSx: page(time),
    pageText: { error: "#B42318", ground: paper(eve), secondary: ink },
    sidebarSx: side(time, true),
    dockSx: {
      ...(eve
        ? { bgcolor: C.wine, borderColor: C.wineLine, boxShadow: "0 10px 28px rgba(60,20,10,.35)", ...licNight, "& > button": { color: C.wineText }, "& > button[data-selected]": activeDock(true), ...avatar }
        : { ...licDay, "& > button": { color: C.brown }, "& > button[data-selected]": activeDock(false), ...avatar }),
      "@media (hover: hover)": { "& > button:not([data-selected]):hover": staffPoint(eve) },
      "& > button:not([data-selected]):focus-visible": { ...staffPoint(eve), ...staffRing(eve) },
      "& > button[data-selected]:focus-visible": staffRing(true),
    },
    tileSx: maiTileSx,
    menuSx: maiMenu(time),
  };
};
