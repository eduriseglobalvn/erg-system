import { noel, NOEL_ART } from "./erg-seasonal-noel";

/** Banner sky running down into snow hills, with a berry active row; applied to the staff sidebar paper during Christmas. */
export const noelSidebarSx = {
  background: `linear-gradient(180deg, ${noel.skyTop} 0%, ${noel.skyMid} 46%, ${noel.white} 100%)`,
  borderColor: noel.skyBorder,
  "& .noel-icon": { color: noel.spruce },
  "& .erg-nav-node .MuiListItemButton-root:not([aria-current])": { color: noel.plum },
  "& .MuiTypography-root": { color: noel.plumMuted },
  "& .erg-brand-tile": { background: noel.berry },
  "& .erg-nav-badge": { backgroundColor: noel.berry, color: noel.white },
  "& .MuiAvatar-root": { backgroundColor: noel.slate },
  "& [aria-current='page']": { background: noel.berry, color: noel.white, "& .noel-icon": { color: noel.white }, "@media (hover: hover)": { "&:hover": { background: noel.berryDark } } },
  "@media (hover: hover)": { "& .erg-nav-node .MuiListItemButton-root:hover:not([aria-current])": { backgroundColor: noel.skyHover } },
  "& .erg-nav-bottom": { backgroundImage: `url(${NOEL_ART}pines.svg), url(${NOEL_ART}hills.svg)`, backgroundPosition: "right 18px top 0, 0 0", backgroundRepeat: "no-repeat", backgroundSize: "58px 46px, 100% 100%", pt: "46px" },
} as const;

/** Phone dock of the staff shells: spruce icons, a berry active pill. */
export const noelDockSx = {
  "& > button": { color: noel.spruce },
  "& > button[data-selected]": { bgcolor: noel.berry, color: noel.white, "& .MuiTypography-root": { color: noel.white }, "@media (hover: hover)": { "&:hover": { bgcolor: noel.berryDark } } },
  "& .erg-dock-avatar": { bgcolor: noel.skyMid, color: noel.berryDark },
} as const;

/** Icon square and count badge of the phone function sheets. */
export const noelTileSx = { badge: { bgcolor: noel.berry, color: noel.white }, icon: { bgcolor: noel.skyMid, color: noel.spruce } } as const;

/** Hand-lettered greeting above the account card. */
export const noelWishSx = { color: noel.plum, fontFamily: noel.script, fontSize: 20, fontWeight: 700, left: 20, lineHeight: 1.1, position: "absolute", top: 18, transform: "rotate(-3deg)" } as const;
