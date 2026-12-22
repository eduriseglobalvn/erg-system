import { getContrastRatio } from "@mui/material/styles";
import { describe, expect, it } from "vitest";
import { ERG_SCHEME_IDS, ergAlpha, ergSchemeCssVars, ergSchemes } from "./erg-color-schemes";
import { createErgTheme } from "./erg-enterprise-theme";
import { ergEnterpriseTokens } from "./erg-enterprise-tokens";

describe("ERG colour schemes", () => {
  it("renders light where no scheme is set: every themed token falls back to the light value", () => {
    expect(ergEnterpriseTokens.color.primary).toBe("var(--erg-color-primary, #0071E3)");
    expect(ergEnterpriseTokens.statusTint.error.bg).toBe("var(--erg-tint-error-bg, #FFEDEA)");
    expect(ergSchemeCssVars("light")).toEqual({});
  });

  it("emits every token of a scheme, with channel twins for solid colours", () => {
    const vars = ergSchemeCssVars("warm");
    expect(vars["--erg-color-surface"]).toBe("#28231F");
    expect(vars["--erg-color-surface-rgb"]).toBe("40 35 31");
    expect(vars["--erg-color-successSoft-rgb"]).toBeUndefined();
    expect(Object.keys(vars).filter((name) => name.startsWith("--erg-color-") && !name.endsWith("-rgb"))).toHaveLength(Object.keys(ergEnterpriseTokens.color).length);
  });

  it("ergAlpha follows the scheme for tokens and matches MUI alpha for plain colours", () => {
    expect(ergAlpha(ergEnterpriseTokens.color.primary, 0.5)).toBe("rgb(var(--erg-color-primary-rgb, 0 113 227) / 0.5)");
    expect(ergAlpha("#0071E3", 0.5)).toBe("rgba(0, 113, 227, 0.5)");
  });

  it.each(Object.entries(ergSchemes.warm.accent.tierTitle))("ergAlpha takes the %s rank colour and follows the scheme", (tier, warm) => {
    const token = ergEnterpriseTokens.tierTitle[tier as keyof typeof ergEnterpriseTokens.tierTitle];
    expect(ergAlpha(token, 0.12)).toMatch(new RegExp(`^rgb\\(var\\(--erg-tierTitle-${tier}-rgb, \\d+ \\d+ \\d+\\) / 0\\.12\\)$`));
    const channels = [1, 3, 5].map((at) => parseInt(warm.slice(at, at + 2), 16)).join(" ");
    expect(ergSchemeCssVars("warm")[`--erg-tierTitle-${tier}-rgb`]).toBe(channels);
  });

  it.each(ERG_SCHEME_IDS)("%s keeps text readable (WCAG AA) on cards and on the primary button", (id) => {
    const c = ergSchemes[id].color;
    for (const ink of [c.text, c.textSecondary, c.textMuted]) expect(getContrastRatio(ink, c.surface)).toBeGreaterThanOrEqual(4.5);
    expect(getContrastRatio(c.onPrimary, c.primary)).toBeGreaterThanOrEqual(4.5);
    for (const tint of Object.values(ergSchemes[id].statusTint)) expect(getContrastRatio(tint.color, tint.bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(ERG_SCHEME_IDS)("%s keeps rank names, streak text and text on status fills readable", (id) => {
    const { accent, color: c } = ergSchemes[id];
    for (const ink of [...Object.values(accent.tierTitle), accent.fire.ink]) {
      for (const bg of [c.surface, c.surfaceRaised]) expect(getContrastRatio(ink, bg)).toBeGreaterThanOrEqual(4.5);
    }
    // Text on solid error/success fills uses contrastText, never plain white (2.3:1 on the dark schemes' light reds).
    const { palette } = createErgTheme(id);
    for (const tone of [palette.error, palette.success, palette.primary]) {
      expect(getContrastRatio(tone.contrastText, tone.main)).toBeGreaterThanOrEqual(getContrastRatio("#FFFFFF", tone.main));
      if (palette.mode === "dark") expect(getContrastRatio(tone.contrastText, tone.main)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("builds a dark MUI theme for dark schemes and reuses it", () => {
    const night = createErgTheme("night");
    expect(night.palette.mode).toBe("dark");
    expect(night.palette.background.paper).toBe("#1A263C");
    expect(createErgTheme("night")).toBe(night);
    expect(createErgTheme("sepia").palette.mode).toBe("light");
  });
});
