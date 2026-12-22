import type { NoelTime } from "@/domain/seasonal/noel-season";

import { ergEnterpriseTokens as t } from "./erg-enterprise-tokens";
import { noel } from "./erg-seasonal-noel";
import { noelArtSx } from "./erg-seasonal-noel-art";

// Student sidebar at Christmas: a cream station by day, a teal snowy night in the evening.
const LOOK = {
  day: { paper: "#FFF8EC", text: "#0F4C5C", muted: "#4D6B70", line: "#E6DCC8", hover: "#E3F6EE", badge: "#F2B84B", badgeInk: "#3D2A12", duo: "#F2B84B", active: "radial-gradient(90px 46px at 22px 50%, #2A6E78, #0F4C5C 100%)", activeText: "#FFF8EC", activeDuo: "#F2B84B" },
  evening: { paper: "linear-gradient(180deg, #0F4C5C 0%, #1B6F7A 62%, #2A8089 100%)", text: "#F4FBF8", muted: "#E3F4F3", line: "transparent", hover: "rgba(6, 45, 56, 0.34)", badge: "#6DBECB", badgeInk: "#0B2F38", duo: "#F6D58A", active: "radial-gradient(120% 160% at 18% 40%, #FFD98A, #F2B84B 70%)", activeText: "#2A1B0E", activeDuo: "#FFF6DD" },
} as const;

/** The picker's miniatures, painted in the colours the two looks really use. */
export const noelSwatches = {
  day: { color: { surfaceSubtle: "#BFE3E5", surface: LOOK.day.paper, border: LOOK.day.line, primary: LOOK.day.text, text: LOOK.day.text, textMuted: LOOK.day.muted, success: "#1C5F6C", danger: LOOK.day.badge } },
  evening: { color: { surfaceSubtle: "#0F4C5C", surface: "#1B6F7A", border: "#2A8089", primary: "#F2B84B", text: LOOK.evening.text, textMuted: LOOK.evening.muted, success: LOOK.evening.badge, danger: LOOK.evening.duo } },
} as const;

/** Full-bleed art: the card has 10px side padding, 14px on top and 10px below. */
const bleed = { mx: "-10px" } as const;
const SHORT = "@media (max-height: 739px)";
const TINY = "@media (max-height: 659px)";

export const noelStudentSx = {
  dock: { "--noel-duo": "#F2B84B", "--noel-duo-o": "1", display: "contents" },
  sidebar: (time: NoelTime) => {
    const c = LOOK[time];
    return {
      "--noel-duo": c.duo,
      "--noel-duo-o": "1",
      background: c.paper,
      borderColor: time === "day" ? c.line : "transparent",
      color: c.text,
      overflow: "hidden",
      "& .MuiTypography-root": { color: "inherit" },
      "& nav > .MuiTypography-root": { color: c.muted, pt: 0.75 },
      // Shorter rows on shorter windows, so more of the menu is in reach without scrolling.
      "@media (max-height: 799px)": { "& .MuiListItemButton-root": { height: 34, minHeight: 34 } },
      "& .MuiListItemButton-root, & .MuiIconButton-root": { color: c.text },
      "& .MuiListItemButton-root[aria-current='page']": { "--noel-duo": c.activeDuo, background: c.active, color: c.activeText },
      "@media (hover: hover)": {
        "& .MuiListItemButton-root:hover:not([aria-current]), & .MuiIconButton-root:hover": { backgroundColor: c.hover, color: c.text },
        "& .MuiListItemButton-root[aria-current='page']:hover": { background: c.active, color: c.activeText },
        "& [data-design='sidebar-profile']:hover": { backgroundColor: c.hover },
      },
      "& .erg-student-badge": { backgroundColor: c.badge, color: c.badgeInk },
      "& [data-design='sidebar-profile']": { backgroundColor: "transparent", color: c.text },
      // Profile and bell sit side by side in one frame; a ring in the text colour reads on both looks.
      "& [data-design='sidebar-account'] .MuiButtonBase-root.Mui-focusVisible": { outline: "2px solid currentColor", outlineOffset: "-2px" },
      "& .noel-account": time === "day"
        ? { borderColor: c.line }
        : { ...bleed, "--noel-duo": "#8CCBD0", bgcolor: "#F4FDFD", borderTop: 0, color: "#0B2F38", mb: "-10px", mt: 0, pb: 1.25, pl: 2.25, pr: 1.75, "& .MuiIconButton-root": { color: "#0B2F38" } },
      // The workspace switcher is the nameplate: a signboard by day, frosted glass in the evening.
      "& .noel-switcher .MuiButtonBase-root": time === "day"
        ? { bgcolor: "#FFFDF7", border: "2px solid #0F4C5C", borderRadius: `${t.radius.control}px`, boxShadow: "0 3px 0 #E6DCC8" }
        : { bgcolor: "rgba(244, 251, 248, 0.09)", borderColor: "rgba(244, 251, 248, 0.28)" },
      "& .noel-switcher .MuiSvgIcon-root": { "--noel-duo": "currentColor" },
      "& .noel-switcher .MuiButtonBase-root > .MuiSvgIcon-root": { color: c.text },
    } as const;
  },
  /** One frame, as wide as the nav pills: profile and bell on the avatar row, streak on its own row. */
  account: (time: NoelTime) => ({ alignItems: "center", bgcolor: time === "day" ? "transparent" : "rgba(244, 251, 248, 0.09)", borderRadius: `${t.radius.card}px`, columnGap: 0.25, display: "grid", flexShrink: 0, gridTemplateColumns: "minmax(0, 1fr) auto", mb: 0.75, p: 0.5, rowGap: 0.75 }) as const,
  profile: { border: 0, borderRadius: `${t.radius.control}px`, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", minWidth: 0, p: 0.25, textAlign: "left" },
  // Three lines before the ellipsis, beside the 108px rank crest: a Vietnamese given name comes last and is the part to keep.
  name: { display: "-webkit-box", overflow: "hidden", overflowWrap: "anywhere", WebkitBoxOrient: "vertical", WebkitLineClamp: 3 },
  brand: (time: NoelTime) =>
    time === "day"
      ? ({ bgcolor: "#FFFDF7", border: "2px solid #0F4C5C", borderRadius: `${t.radius.control}px`, boxShadow: "0 3px 0 #E6DCC8", flex: 1, minWidth: 0, position: "relative", px: 1.25, py: 0.5 } as const)
      : ({ flex: 1, minWidth: 0, position: "relative", px: 1.25 } as const),
  head: { ...bleed, flexShrink: 0, height: 92, mb: "-4px", mt: "-14px", overflow: "hidden", position: "relative", [SHORT]: { height: 58 } },
  sky: { ...bleed, flexShrink: 0, height: 56, mb: "-20px", mt: "-14px", overflow: "hidden", pointerEvents: "none", position: "relative" },
  cover: { display: "block", height: "100%", objectFit: "cover", objectPosition: "bottom", width: "100%" },
  smoke: (index: number) => ({ ...noelArtSx.steam(0, 0, 0, index), height: 11, left: "62%", top: "14%", width: 11, [SHORT]: { display: "none" } }) as const,
  dayFoot: { ...bleed, display: "block", flexShrink: 0, maxWidth: "none", mb: "-10px", width: "calc(100% + 20px)", [SHORT]: { display: "none" } },
  hills: { ...bleed, display: "block", flexShrink: 0, height: 84, maxWidth: "none", mb: "-1px", mt: -1, width: "calc(100% + 20px)", [SHORT]: { display: "none" } },
  /** The low snow edge that stands in for the foot art on short windows. */
  edge: (time: NoelTime) => ({ ...bleed, display: "none", flexShrink: 0, maxWidth: "none", mb: time === "day" ? "-10px" : "-1px", width: "calc(100% + 20px)", [SHORT]: { display: "block" }, [TINY]: { display: "none" } }) as const,
  /** Over the crest's 36px avatar and its ring. */
  tierCap: { height: 42, left: 17, top: 17, width: 42, pointerEvents: "none", position: "absolute", transform: "translate(-6px, -5px) rotate(-18deg) scale(0.6)", transformOrigin: "50% 0", zIndex: 2 },
  avatar: (lamp: boolean) => ({ flexShrink: 0, height: 56, position: "relative", width: 52, "& > img": { display: "block", height: "100%", width: "100%" }, "& > .MuiAvatar-root": { bgcolor: "transparent", color: lamp ? "#0B333E" : noel.white, height: 34, left: "50%", ml: "-17px", position: "absolute", top: lamp ? 10 : 11, width: 34 } }) as const,
} as const;
