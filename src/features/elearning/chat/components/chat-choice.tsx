import type { ReactElement, ReactNode } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** One radio option as a card: the whole text is its label; `children` sit below it, inside the card. */
export function ChatChoice({ control, label, text, on, suggested, children }: {
  control: ReactElement;
  label: string;
  text: string;
  on: boolean;
  suggested?: boolean;
  children?: ReactNode;
}) {
  return (
    <Box sx={{ bgcolor: on ? t.color.primarySofter : "background.paper", border: 1, borderColor: on ? "primary.main" : "divider", borderRadius: `${t.radius.control}px` }}>
      <Box component="label" sx={{ alignItems: "flex-start", cursor: "pointer", display: "flex", gap: 0.5, pl: 0.5, pr: 1.5, py: 0.75 }}>
        {control}
        <Box component="span" sx={{ minWidth: 0, pt: 0.875 }}>
          <Typography component="span" sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 0.75 }} variant="subtitle2">
            {label}{suggested ? <ErgStatusChip dot={false} label="Gợi ý" tone="info" /> : null}
          </Typography>
          <Typography color="text.secondary" component="span" sx={{ display: "block" }} variant="body2">{text}</Typography>
        </Box>
      </Box>
      {children}
    </Box>
  );
}
