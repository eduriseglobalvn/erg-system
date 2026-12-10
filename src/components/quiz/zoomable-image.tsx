import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import type { SxProps, Theme } from "@mui/material/styles";
import { useState, type SyntheticEvent } from "react";

import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

// Inside an answer option the image only enlarges: its events must not reach the option button (the dialog is portaled
// in the DOM but React still bubbles its events through the option).
const stop = (event: SyntheticEvent) => event.stopPropagation();

/** A quiz image that opens enlarged on click: fits the screen, pinch-zooms on phones, closes with X, Esc or a tap outside. */
export function ZoomableImage({ alt, src, sx }: { alt: string; src: string; sx?: SxProps<Theme> }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Box
        component="img"
        src={src}
        alt={alt}
        title="Bấm để phóng to"
        onClick={(event) => {
          stop(event);
          event.preventDefault();
          setOpen(true);
        }}
        onMouseDown={stop}
        onTouchStart={stop}
        sx={[{ cursor: "zoom-in" }, ...(Array.isArray(sx) ? sx : [sx])]}
      />
      <Dialog
        maxWidth={false}
        onClick={stop}
        onClose={() => setOpen(false)}
        onKeyDown={stop}
        open={open}
        slotProps={{ paper: { "aria-label": alt || "Ảnh phóng to", sx: { bgcolor: "transparent", boxShadow: "none", m: 1, maxHeight: "calc(100% - 16px)", maxWidth: "calc(100% - 16px)", overflow: "visible" } } }}
      >
        <Box
          component="img"
          src={src}
          alt={alt}
          // Default touch-action keeps the browser's pinch-zoom on phones; the image fits the screen to start with.
          sx={{ bgcolor: "background.paper", borderRadius: `${tokens.radius.card}px`, display: "block", maxHeight: "calc(100vh - 16px)", maxWidth: "calc(100vw - 16px)", objectFit: "contain", touchAction: "pinch-zoom" }}
        />
        <IconButton
          aria-label="Đóng ảnh"
          onClick={() => setOpen(false)}
          sx={{ bgcolor: "background.paper", boxShadow: tokens.shadow.float, position: "fixed", right: 12, top: 12, "&:hover": { bgcolor: "background.paper" } }}
        >
          <CloseRoundedIcon />
        </IconButton>
      </Dialog>
    </>
  );
}
