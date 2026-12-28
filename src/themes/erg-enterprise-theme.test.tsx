import { ThemeProvider } from "@mui/material/styles";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { render, screen } from "@testing-library/react";
import "dayjs/locale/vi";
import { describe, expect, it } from "vitest";
import { ergEnterpriseTheme } from "./erg-enterprise-theme";
import { ergEnterpriseTokens } from "./erg-enterprise-tokens";

describe("ERG enterprise theme", () => {
  it("uses the approved operational dimensions and typography", () => {
    expect(ergEnterpriseTokens.size.header).toBe(64);
    expect(ergEnterpriseTokens.size.sidebar).toBe(264);
    expect(ergEnterpriseTheme.shape.borderRadius).toBe(8);
    expect(ergEnterpriseTheme.palette.primary.main).toBe("#0071E3");
    expect(ergEnterpriseTheme.typography.fontFamily).toContain("Be Vietnam Pro");
    expect(ergEnterpriseTheme.typography.body2.fontSize).toBe(14);
  });

  it("gives every field 16px text on touch screens so iOS does not zoom on focus", () => {
    const baseline = ergEnterpriseTheme.components?.MuiCssBaseline?.styleOverrides as Record<string, Record<string, { fontSize?: string }>>;
    const touch = baseline["@media (hover: none) and (pointer: coarse)"];

    expect(touch["input, select, textarea, .MuiInputBase-input, .MuiNativeSelect-select"].fontSize).toBe("16px !important");
  });

  it("keeps operational motion restrained and accessible", () => {
    const componentOverrides = JSON.stringify(ergEnterpriseTheme.components);

    expect(componentOverrides).toContain("prefers-reduced-motion: reduce");
    expect(componentOverrides).not.toContain("linear-gradient");
    expect(ergEnterpriseTheme.components?.MuiButtonBase).toBeDefined();
    expect(ergEnterpriseTheme.components?.MuiDrawer).toBeDefined();
    expect(ergEnterpriseTheme.components?.MuiMenu).toBeDefined();
    expect(ergEnterpriseTheme.components?.MuiTabs).toBeDefined();
    expect(ergEnterpriseTheme.components?.MuiSnackbar).toBeDefined();
  });

  it("labels date picker weekdays T2 to CN", () => {
    render(
      <ThemeProvider theme={ergEnterpriseTheme}>
        <LocalizationProvider adapterLocale="vi" dateAdapter={AdapterDayjs}>
          <DatePicker open />
        </LocalizationProvider>
      </ThemeProvider>,
    );

    expect(screen.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["T2", "T3", "T4", "T5", "T6", "T7", "CN"]);
  });
});
