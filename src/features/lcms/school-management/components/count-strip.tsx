import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Paper from "@mui/material/Paper";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type CountStripItem<V extends string> = { color: string; count: number; label: string; value: V };

/** Counts in one ruled strip; a press narrows the list below to them, a second press shows everything (the first item) again. */
export function CountStrip<V extends string>({ items, label, onChange, value }: { items: ReadonlyArray<CountStripItem<V>>; label: string; onChange: (value: V) => void; value: V | null }) {
  return (
    <Paper aria-label={label} role="group" sx={{ overflow: "hidden" }} variant="outlined">
      <Box sx={{ bgcolor: t.color.divider, display: "grid", gap: "1px", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: `repeat(${items.length}, minmax(0, 1fr))` }, "& > :first-of-type": { gridColumn: { xs: items.length % 2 ? "span 2" : "auto", md: "auto" } } }}>
        {items.map((item) => {
          const on = value === item.value;
          return (
            <ButtonBase
              aria-pressed={on}
              key={item.value}
              onClick={() => onChange(on ? items[0].value : item.value)}
              sx={{
                bgcolor: on ? t.color.primarySofter : "background.paper",
                boxShadow: on ? `inset 0 -2px 0 ${t.color.primary}` : "none",
                color: "text.secondary",
                gap: 1.25,
                justifyContent: "flex-start",
                minHeight: 52,
                px: 2,
                textAlign: "left",
                ...t.type.small,
                "&:hover": { bgcolor: t.color.primarySofter },
                "&:focus-visible": { boxShadow: `inset 0 0 0 2px ${t.color.primary}` },
              }}
            >
              <Box aria-hidden component="span" sx={{ bgcolor: item.color, borderRadius: "50%", flexShrink: 0, height: 8, width: 8 }} />
              <Box component="strong" sx={{ color: "text.primary", fontVariantNumeric: "tabular-nums", typography: "h3" }}>{item.count.toLocaleString("vi-VN")}</Box>
              {item.label}
            </ButtonBase>
          );
        })}
      </Box>
    </Paper>
  );
}
