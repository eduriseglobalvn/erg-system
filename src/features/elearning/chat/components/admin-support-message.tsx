import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import type { ChatMessage } from "../api/chat-api";
import { chatBrandGradient } from "./chat-styles";

/** A message as support staff read it: no hearts or reporting, and each picture opens full size. */
export function AdminSupportMessage({ message, label, mine = false, highlight = false, note }: {
  message: ChatMessage;
  label: string;
  mine?: boolean;
  highlight?: boolean;
  /** Added to the line above the message. */
  note?: string;
}) {
  const [zoomed, setZoomed] = useState<string | null>(null);
  return (
    <Box data-reported={highlight || undefined} sx={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "70%", minWidth: 0 }}>
      <Typography color="text.secondary" component="p" sx={{ px: 1.5, textAlign: mine ? "right" : "left" }} variant="caption">{`${label} · ${formatDateTimeVi(message.createdAt)}${note ? ` · ${note}` : ""}${message.hidden ? " · Đã ẩn" : ""}`}</Typography>
      <Box sx={{ background: mine ? chatBrandGradient : highlight ? t.statusTint.error.bg : t.statusTint.neutral.bg, border: 1, borderColor: highlight ? "error.main" : "transparent", borderRadius: `${t.radius.xl}px`, color: mine ? "primary.contrastText" : "text.primary", px: 1.5, py: 1 }}>
        {message.body ? <Typography sx={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }} variant="body2">{message.body}</Typography> : null}
        {message.attachments.map((image) => image.url ? (
          <ButtonBase aria-label="Xem ảnh lớn" key={image.id} onClick={() => setZoomed(image.url ?? null)} sx={{ display: "block", mt: 0.5 }}>
            <Box alt="Ảnh đính kèm" component="img" src={image.url} sx={{ display: "block", maxHeight: 160, maxWidth: "100%" }} />
          </ButtonBase>
        ) : null)}
      </Box>
      <ErgDialog maxWidth="lg" onClose={() => setZoomed(null)} open={zoomed !== null} title="Ảnh đính kèm">
        {zoomed ? <Box alt="Ảnh cỡ lớn" component="img" src={zoomed} sx={{ display: "block", height: "auto", maxWidth: "100%", mx: "auto" }} /> : null}
      </ErgDialog>
    </Box>
  );
}
