import { useState } from "react";
import BrokenImageOutlinedIcon from "@mui/icons-material/BrokenImageOutlined";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** A picture in a message: opens full size on click, and says so when it cannot be loaded instead of a broken icon. */
export function ChatImage({ src, maxHeight = 240 }: { src: string; maxHeight?: number }) {
  const [failed, setFailed] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  if (failed) {
    return (
      <Box sx={{ alignItems: "center", bgcolor: t.statusTint.neutral.bg, borderRadius: `${t.radius.xl}px`, color: "text.secondary", display: "flex", gap: 1, px: 1.5, py: 1.25 }}>
        <BrokenImageOutlinedIcon fontSize="small" />
        <Typography variant="body2">Không tải được ảnh</Typography>
      </Box>
    );
  }
  return (
    <>
      <ButtonBase aria-label="Xem ảnh lớn" onClick={() => setZoomed(true)} sx={{ borderRadius: `${t.radius.xl}px`, display: "block", maxWidth: "100%", overflow: "hidden" }}>
        <Box alt="Ảnh đính kèm" component="img" loading="lazy" onError={() => setFailed(true)} src={src} sx={{ display: "block", height: "auto", maxHeight, maxWidth: "100%", objectFit: "contain" }} />
      </ButtonBase>
      <ErgDialog maxWidth="lg" onClose={() => setZoomed(false)} open={zoomed} title="Ảnh đính kèm">
        <Box alt="Ảnh cỡ lớn" component="img" src={src} sx={{ display: "block", height: "auto", maxWidth: "100%", mx: "auto" }} />
      </ErgDialog>
    </>
  );
}
