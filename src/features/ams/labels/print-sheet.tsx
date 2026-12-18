import Box from "@mui/material/Box";
import GlobalStyles from "@mui/material/GlobalStyles";
import Typography from "@mui/material/Typography";

import { AmsQrCode } from "@/features/ams/labels/ams-qr-code";
import { labelUrl } from "@/features/ams/labels/label-token";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { radius, font } = ergEnterpriseTokens;

/** The QR encodes the scan URL of `qrToken`, so a plain phone camera opens the app. */
export type LabelCell = { kind: "label"; code: string; hint: string; qrToken: string } | { kind: "separator"; text: string };

// Hide the app chrome when printing; only the sheet stays visible.
const PRINT_STYLES = {
  "@media print": {
    "body *": { visibility: "hidden" },
    ".ams-print-area, .ams-print-area *": { visibility: "visible" },
    ".ams-print-area": { left: 0, margin: 0, position: "absolute", top: 0, width: "100%" },
  },
};

/** A4 sticker sheet (5 columns). Separator cells span the full row, white on black. */
export function PrintSheet({ cells }: { cells: LabelCell[] }) {
  return (
    <>
      <GlobalStyles styles={PRINT_STYLES} />
      <Box
        className="ams-print-area"
        sx={{ bgcolor: "background.paper", border: "1px solid", borderColor: "divider", display: "grid", gap: 0.75, gridTemplateColumns: "repeat(5, minmax(0, 1fr))", maxWidth: 640, mx: "auto", p: 2 }}
      >
        {cells.map((cell, i) =>
          cell.kind === "separator" ? (
            <Typography
              key={i}
              sx={{ bgcolor: "text.primary", borderRadius: `${radius.control / 2}px`, color: "background.paper", gridColumn: "1 / -1", p: 1, textAlign: "center" }}
              variant="caption"
            >
              {cell.text}
            </Typography>
          ) : (
            <Box key={i} sx={{ alignItems: "center", border: "1px dashed", borderColor: "text.disabled", borderRadius: `${radius.control / 2}px`, display: "flex", gap: 0.75, minWidth: 0, p: 0.75 }}>
              <AmsQrCode size={48} value={labelUrl(cell.qrToken)} />
              <Box sx={{ minWidth: 0 }}>
                <Typography noWrap sx={{ fontFamily: font.mono }} title={cell.code} variant="caption">{cell.code}</Typography>
                <Typography color="text.secondary" noWrap sx={{ display: "block" }} title={cell.hint} variant="caption">{cell.hint}</Typography>
              </Box>
            </Box>
          ),
        )}
      </Box>
    </>
  );
}
