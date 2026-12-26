/* The boats theme's swatches, apart so the student's theme picker gets them without the theme's chunk. */
import type { SeasonTime, ThemeSwatch } from "@/components/seasonal/new-year/types";

export const thBase = { red: "#A8322A", night: "#4A2A26", white: "#FFFFFF" } as const;

const swatch = (surfaceSubtle: string, surface: string, border: string, text: string, textMuted: string): ThemeSwatch => ({ color: { surfaceSubtle, surface, border, primary: thBase.red, text, textMuted, success: "#2E7D4F", danger: "#C62828" } });
export const thSwatches: Record<SeasonTime, ThemeSwatch> = {
  day: swatch("#FDF7EE", thBase.white, "#E2C9A4", "#3B2317", "#6F4C38"),
  evening: swatch(thBase.night, "#5A342E", "#7A4C40", "#F9EBD3", "#E6CBB0"),
};
