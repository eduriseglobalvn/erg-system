import BeachAccessIcon from "@mui/icons-material/BeachAccess";
import EditDocumentIcon from "@mui/icons-material/EditDocument";
import HomeWorkIcon from "@mui/icons-material/HomeWork";
import WorkHistoryIcon from "@mui/icons-material/WorkHistory";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import type { SvgIconProps } from "@mui/material/SvgIcon";
import Typography from "@mui/material/Typography";
import type { ComponentType } from "react";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import type { RequestType, RequestView } from "../../api/timekeeping-types";
import { IconTile } from "../punch/punch-card";
import { requestTimeText, requestTitle, STATUS_CHIP } from "./request-model";

/** Icon of each request type, shared by G06 rows, the G07 picker and the G10 header. */
export const REQUEST_ICON: Record<RequestType, ComponentType<SvgIconProps>> = {
  LEAVE: BeachAccessIcon,
  EXPLANATION: EditDocumentIcon,
  WFH: HomeWorkIcon,
  BUSINESS: WorkHistoryIcon,
};

/** One row of the G06 list: type icon, title and time, the note, then the status (the only colour in the row). */
export function RequestListItem({ request, onOpen }: { request: RequestView; onOpen: (id: string) => void }) {
  const status = STATUS_CHIP[request.status ?? "PENDING"];
  const Icon = REQUEST_ICON[request.type ?? "LEAVE"];
  return (
    <ButtonBase
      onClick={() => request.id && onOpen(request.id)}
      sx={{ alignItems: "center", display: "flex", gap: 1.5, justifyContent: "stretch", px: 2, py: 1.5, textAlign: "left", width: "100%", "&:hover": { bgcolor: "action.hover" } }}
    >
      <IconTile small tone="neutral"><Icon /></IconTile>
      <Box sx={{ alignItems: "center", columnGap: 3, display: "grid", flex: 1, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 1fr)" }, minWidth: 0 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="div" noWrap variant="subtitle2">{requestTitle(request)}</Typography>
          <Typography color="text.secondary" component="div" variant="caption">{requestTimeText(request)}</Typography>
        </Box>
        {request.note ? <Typography color="text.secondary" component="div" noWrap variant="body2">{request.note}</Typography> : null}
      </Box>
      <Box sx={{ display: "flex", flexShrink: 0, justifyContent: "flex-end", minWidth: { md: 96 } }}><ErgStatusChip label={status.label} tone={status.tone} /></Box>
    </ButtonBase>
  );
}
