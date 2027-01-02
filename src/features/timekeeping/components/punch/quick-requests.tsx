import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import type { RequestType } from "../../api/timekeeping-types";
import { REQUEST_ICON } from "../requests/request-list-item";
import { FORM_TYPE } from "../requests/request-model";
import { useRequestsNav } from "../requests/use-requests-nav";
import { IconTile, PunchCard, type TkTone } from "./punch-card";

const ACTIONS: ReadonlyArray<{ type: RequestType; label: string; tone: TkTone }> = [
  { type: "LEAVE", label: "Nghỉ phép", tone: "info" },
  { type: "EXPLANATION", label: "Giải trình", tone: "warning" },
  { type: "BUSINESS", label: "Công tác", tone: "success" },
  { type: "WFH", label: "Tại nhà", tone: "info" },
];

/** One tap to each request form. */
export function QuickRequests() {
  const nav = useRequestsNav();
  return (
    <PunchCard sx={{ px: 1, py: 1.5 }}>
      <Typography component="h2" sx={{ mb: 0.5, px: { xs: 1, md: 1.5 } }} variant="h6">Tạo đơn nhanh</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
        {ACTIONS.map(({ type, label, tone }) => {
          const Icon = REQUEST_ICON[type];
          return (
            <ButtonBase key={type} onClick={() => nav.toForm(FORM_TYPE[type])} sx={{ borderRadius: `${ergEnterpriseTokens.radius.control}px`, flexDirection: "column", gap: 0.75, py: 1, "&:hover": { bgcolor: "action.hover" } }}>
              <IconTile tone={tone}><Icon /></IconTile>
              <Typography component="span" variant="caption">{label}</Typography>
            </ButtonBase>
          );
        })}
      </Box>
    </PunchCard>
  );
}
