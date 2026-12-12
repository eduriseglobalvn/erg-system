import { render, screen } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { describe, expect, it } from "vitest";
import { createErgTheme } from "@/themes/erg-enterprise-theme";
import { ErgDialog, ErgEmptyState, ErgPageSurface } from "./index";

// BUG-082: shared surfaces painted #FFFFFF stayed white when a student picked a dark colour scheme.
describe("ERG surfaces follow the colour scheme", () => {
  it("paints page, empty state and dialog with the dark scheme's paper, not white", () => {
    const night = createErgTheme("night");
    render(
      <ThemeProvider theme={night}>
        <ErgPageSurface data-testid="surface">
          <ErgEmptyState title="Chưa có bài" />
        </ErgPageSurface>
        <ErgDialog open title="Hộp thoại" onClose={() => {}}>nội dung</ErgDialog>
      </ThemeProvider>,
    );
    const paper = getComputedStyle(document.body.appendChild(Object.assign(document.createElement("div"), { style: `background-color: ${night.palette.background.paper}` }))).backgroundColor;
    const surfaces = [screen.getByTestId("surface"), screen.getByText("Chưa có bài").parentElement!, screen.getByRole("dialog")];
    for (const el of surfaces) {
      const bg = getComputedStyle(el).backgroundColor;
      expect(bg).not.toBe("rgb(255, 255, 255)");
      expect(bg).toBe(paper);
    }
  });
});
