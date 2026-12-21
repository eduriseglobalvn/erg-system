// Student tier crest (avatar frame + hanging banner): banner cloth gradient (top, middle, bottom) and the light accent per tier.
// Own file: only the lazy student sidebar uses it, so it must not grow the shell chunk (see erg-pet-shop-tokens.ts).
export type CrestKey = "go" | "sat" | "dong" | "bac" | "vang" | "bk" | "lb" | "kc" | "ct" | "dct" | "td";

export const ergTierCrestTokens: Record<CrestKey, { cloth: readonly [string, string, string]; light: string }> = {
  go: { cloth: ["#A9743F", "#6E4520", "#4E3016"], light: "#E9C79A" },
  sat: { cloth: ["#8E96A0", "#4A515B", "#353A42"], light: "#DDE2E8" },
  dong: { cloth: ["#D08850", "#8A431A", "#5E2C10"], light: "#F3C49B" },
  bac: { cloth: ["#B8C1CE", "#7C8698", "#565F70"], light: "#F4F6F9" },
  vang: { cloth: ["#E0B23A", "#A86F00", "#7A5000"], light: "#FFE08A" },
  bk: { cloth: ["#3FA79C", "#1E6B64", "#154F4A"], light: "#BFF3EC" },
  // lb / dct: art exists but the backend has no such tier yet.
  lb: { cloth: ["#3DBE8B", "#18805A", "#0F5A3F"], light: "#B5F2D8" },
  kc: { cloth: ["#5B8DF5", "#3B4FC8", "#2A2E8F"], light: "#C9D8FF" },
  ct: { cloth: ["#B0266B", "#7A1FA2", "#4E1270"], light: "#F7C8E4" },
  dct: { cloth: ["#E0484F", "#A11D35", "#6B1024"], light: "#FFC2C6" },
  td: { cloth: ["#2C4BA8", "#1A2B6B", "#101A45"], light: "#FFE08A" },
};
