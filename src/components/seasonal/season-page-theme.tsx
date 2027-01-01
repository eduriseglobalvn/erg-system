import GlobalStyles from "@mui/material/GlobalStyles";
import { ThemeProvider, useTheme, type Theme } from "@mui/material/styles";
import { useCallback, type ReactNode } from "react";

/** Around a staff shell: the season's text colours for the pages inside (dialogs too). */
export function SeasonPageTheme({ children, text }: { children: ReactNode; text?: { error: string; ground: string; secondary: string } }) {
  const filled = useTheme().palette.error.main;
  const patch = useCallback((outer: Theme): Theme => text
    ? { ...outer, palette: { ...outer.palette, background: { ...outer.palette.background, default: text.ground }, error: { ...outer.palette.error, main: text.error }, text: { ...outer.palette.text, secondary: text.secondary } } }
    : outer, [text]);
  return (
    <ThemeProvider theme={patch}>
      {/* The deeper red is for words; a filled danger button keeps the theme's own. Two children at all times, so the shell never remounts. */}
      {text ? <GlobalStyles styles={{ ".MuiButton-contained.MuiButton-colorError": { "--variant-containedBg": filled } }} /> : null}
      {children}
    </ThemeProvider>
  );
}
