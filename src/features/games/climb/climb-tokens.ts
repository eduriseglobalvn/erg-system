// Palette and sizes of the mountain-climb game ("ERG Leo Núi"). The scene and the climbers are drawn in code
// (SVG), so their colours live here on purpose: like hack-tokens.ts, the design-token baseline counts this file
// and nothing else in features/games/climb.
export const CLIMB_GAME_DISPLAY_NAME = "ERG Leo Núi";

export const ck = {
  color: {
    skyTop: "#8FD3FF",
    skyBottom: "#E6F6FF",
    sun: "#FFD45C",
    cloud: "#FFFFFF",
    farPeak: "#B9DDF2",
    rock: "#7C8FA6",
    rockShade: "#62748A",
    snow: "#FFFFFF",
    grass: "#6CC56A",
    grassDark: "#4FA85A",
    trail: "#FFF3D6",
    trailDone: "#FF8A3D",
    camp: "#FFFFFF",
    campDone: "#FF8A3D",
    flag: "#E5484D",
    pole: "#5B4636",
    ink: "#2B2D42",
    white: "#FFFFFF",
    blush: "#FF9AA2",
    rope: "#C98B4A",
    good: "#2E9E5B",
    goodSoft: "#E6F6EC",
    bad: "#D6453D",
    badSoft: "#FDECEA",
    page: "#F2FAFF",
  },
  /** Fur, belly and gear (helmet, backpack) of each climber in climbers.tsx. */
  crew: {
    meo: { fur: "#FFA94D", belly: "#FFE8CC", gear: "#3B82F6" },
    gau: { fur: "#B07B4F", belly: "#F1D9BF", gear: "#22C55E" },
    tho: { fur: "#F4F1EC", belly: "#FFFFFF", gear: "#EC4899" },
    cao: { fur: "#F2643B", belly: "#FFF1E6", gear: "#8B5CF6" },
    ech: { fur: "#69C36B", belly: "#DDF5C8", gear: "#F59E0B" },
    cut: { fur: "#3D4A63", belly: "#FFFFFF", gear: "#EF4444" },
    truc: { fur: "#FFFFFF", belly: "#FFFFFF", gear: "#14B8A6" },
    cu: { fur: "#9B7EDE", belly: "#E9DDFB", gear: "#FACC15" },
  },
  // Font sizes (px) of the labels drawn inside the scene, named by their value.
  fs: { 11: 11, 13: 13, 16: 16, 20: 20, 28: 28, 40: 40 },
  weight: { medium: 500, bold: 700 },
  /** The scene's SVG box; every coordinate of the trail is in these units. */
  scene: { width: 400, height: 600 },
} as const;

/** Below this width (px) the mountain sits on top of the question and follows the player like a camera. */
export const CLIMB_PHONE_MAX_WIDTH = 767;
