import { useState } from "react";
import Box from "@mui/material/Box";

import { ErgButton, ErgDrawer, ErgSelect, ErgTextField } from "@/components/erg-mui";
import { useAmsUpdateIncidentMutation } from "@/features/ams/api/ams-query";
import type { AmsIncident } from "@/features/ams/api/ams-types";
import { AmsKeyValue } from "@/features/ams/components/ams-ui";
import { dateOrDash } from "@/features/ams/schools/schools-common";
import { incidentStatusLabel } from "@/features/ams/utils/ams-format";

export const INCIDENT_STATUSES: AmsIncident["status"][] = ["open", "assigned", "in_progress", "waiting_parts", "resolved"];

export function IncidentDrawer({ incident, canManage, onClose }: { incident: AmsIncident | null; canManage: boolean; onClose: () => void }) {
  return (
    <ErgDrawer description={incident?.assetCode} onClose={onClose} open={incident !== null} title={incident ? `${incident.code} · ${incident.title}` : ""}>
      {incident ? <IncidentForm canManage={canManage} incident={incident} key={incident.id} onDone={onClose} /> : null}
    </ErgDrawer>
  );
}

function IncidentForm({ incident, canManage, onDone }: { incident: AmsIncident; canManage: boolean; onDone: () => void }) {
  const update = useAmsUpdateIncidentMutation();
  const [status, setStatus] = useState(incident.status);
  const [assignee, setAssignee] = useState(incident.assigneeName ?? "");
  const save = () => update.mutate({ id: incident.id, patch: { status, assigneeName: assignee.trim() || null } }, { onSuccess: onDone });
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2, p: 3 }}>
      <Box>
        <AmsKeyValue label="Trường" value={incident.schoolName} />
        <AmsKeyValue label="Báo lúc" value={dateOrDash(incident.reportedAt)} />
        <AmsKeyValue label="Người báo" value={incident.reporterName} />
      </Box>
      <ErgSelect disabled={!canManage} label="Trạng thái" onChange={(e) => setStatus(e.target.value as AmsIncident["status"])} options={INCIDENT_STATUSES.map((s) => ({ value: s, label: incidentStatusLabel(s) }))} value={status} />
      <ErgTextField disabled={!canManage} label="Người phụ trách" onChange={(e) => setAssignee(e.target.value)} value={assignee} />
      {canManage ? <ErgButton loading={update.isPending} onClick={save} variant="contained">Lưu cập nhật</ErgButton> : null}
    </Box>
  );
}
