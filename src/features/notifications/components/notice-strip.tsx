import type { ReactNode } from "react";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

type Props = { severity: "error" | "warning" | "info" | "success"; title: string; meta?: string; children?: ReactNode; actions?: ReactNode };

/** One banner a student cannot miss: a coloured strip with a title, a few lines and its buttons. Stack several inside NoticeStack. */
export function NoticeStrip({ severity, title, meta, children, actions }: Props) {
  return (
    // The tinted alert colours are see-through: a white card under them keeps the page from showing through.
    <Box sx={{ bgcolor: "background.paper", borderRadius: `${t.radius.card}px`, boxShadow: t.shadow.float }}>
    <Alert
      aria-label={title}
      severity={severity}
      // "Khẩn" is a solid colour; the rest are tinted cards.
      variant={severity === "error" ? "filled" : "standard"}
      sx={{ alignItems: "flex-start", border: "1px solid", borderColor: `${severity}.main`, borderRadius: `${t.radius.card}px`, "& .MuiAlert-message": { flex: 1, minWidth: 0 }, ...(severity === "error" ? { "& .MuiButton-text": { color: "inherit" } } : null) }}
    >
      <AlertTitle sx={{ overflowWrap: "anywhere" }}>{title}</AlertTitle>
      {meta ? <Typography variant="caption" sx={{ display: "block", opacity: 0.8 }}>{meta}</Typography> : null}
      {children}
      {actions ? <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1 }}>{actions}</Box> : null}
    </Alert>
    </Box>
  );
}

/** Where the banners float: top of the screen, over the page, centred; nothing here shifts the layout. */
export function NoticeStack({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: "grid",
        gap: 1,
        left: "50%",
        maxHeight: "70dvh",
        overflowY: "auto",
        pointerEvents: "none",
        position: "fixed",
        top: "calc(env(safe-area-inset-top, 0px) + 12px)",
        transform: "translateX(-50%)",
        width: "min(760px, calc(100% - 24px))",
        zIndex: "snackbar",
        "& > *": { pointerEvents: "auto" },
      }}
    >
      {children}
    </Box>
  );
}
