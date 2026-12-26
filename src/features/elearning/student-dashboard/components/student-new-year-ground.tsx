import { useEffect } from "react";
import GlobalStyles from "@mui/material/GlobalStyles";

import { nyGround, nyGroundStyles } from "@/themes/erg-seasonal-new-year-ground";

/** Mounted only with the evening home, so every other tab keeps the cream page. */
export function StudentNewYearGround() {
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    let before: string | null | undefined;
    // A tick late: ErgMuiProvider paints the status bar cream in the same commit.
    const timer = setTimeout(() => {
      before = meta?.getAttribute("content");
      meta?.setAttribute("content", nyGround.page);
    });
    return () => {
      clearTimeout(timer);
      if (before) meta?.setAttribute("content", before);
    };
  }, []);
  return <GlobalStyles styles={nyGroundStyles} />;
}
