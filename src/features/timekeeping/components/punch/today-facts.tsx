import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import type { TodayView } from "../../api/timekeeping-types";
import { hhmm } from "./punch-format";

/** In, out and number of periods of today: three columns at the foot of the punch card. */
export function TodayFacts({ today }: { today: TodayView }) {
  const expectedOut = hhmm(today.expectedOut ?? today.shift?.end);
  const facts = [
    { label: "Vào ca", value: hhmm(today.in?.serverTime) || "Chưa chấm", done: Boolean(today.in) },
    { label: today.out || !expectedOut ? "Ra ca" : "Ra ca dự kiến", value: today.out ? hhmm(today.out.serverTime) : expectedOut || "—", done: Boolean(today.out) },
    { label: "Tiết dạy", value: `${today.periods?.length ?? 0} tiết`, done: true },
  ];
  return (
    <Box component="dl" sx={{ borderTop: 1, borderColor: "divider", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", m: 0, "& > * + *": { borderLeft: 1, borderColor: "divider" } }}>
      {facts.map(({ label, value, done }) => (
        <Box key={label} sx={{ minWidth: 0, px: { xs: 1, md: 3 }, py: 1.75, textAlign: { xs: "center", md: "left" } }}>
          <Typography color="text.secondary" component="dt" variant="caption">{label}</Typography>
          <Typography component="dd" sx={{ color: done ? "text.primary" : "text.secondary", fontVariantNumeric: "tabular-nums", m: 0 }} variant="h5">{value}</Typography>
        </Box>
      ))}
    </Box>
  );
}
