import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import { alpha } from "@mui/material/styles";

import { formatDateTimeVi } from "@/domain/formatters/format-date";

// Enough tiles to cover a tall phone page; the overlay clips the rest.
const TILE_COUNT = 60;

/**
 * Faint repeating "name · code · time" over the player so a screenshot or a phone photo of a question can be traced
 * back to the account. It cannot stop the photo; pointer-events none keeps every control usable.
 */
export function QuizWatermark({ name, code }: { name: string; code?: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const label = [name, code, formatDateTimeVi(now)].filter(Boolean).join(" · ");
  if (!name && !code) return null;

  return (
    <Box
      aria-hidden
      data-testid="quiz-watermark"
      sx={{
        position: "fixed",
        inset: 0,
        overflow: "hidden",
        pointerEvents: "none",
        zIndex: (theme) => theme.zIndex.appBar + 1,
      }}
    >
      <Box
        sx={{
          // Oversized and rotated so the diagonal rows still reach every corner.
          position: "absolute",
          inset: "-50%",
          display: "flex",
          flexWrap: "wrap",
          alignContent: "space-around",
          justifyContent: "space-around",
          gap: 8,
          transform: "rotate(-24deg)",
          color: (theme) => alpha(theme.palette.text.primary, 0.07),
          typography: "body2",
          whiteSpace: "nowrap",
          userSelect: "none",
        }}
      >
        {Array.from({ length: TILE_COUNT }, (_, index) => <span key={index}>{label}</span>)}
      </Box>
    </Box>
  );
}
