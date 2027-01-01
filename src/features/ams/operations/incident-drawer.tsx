import { useState } from "react";
import Box from "@mui/material/Box";

import { ErgButton, ErgDrawer, ErgSelect, ErgTextField } from "@/components/erg-mui";
import { useAmsUpdateIncidentMutation } from "@/features/ams/api/ams-query";
import type { AmsIncident } from "@/features/ams/api/ams-types";
import { AmsMoneyField, parseVnd } from "@/features/ams/components/ams-form";
import { AmsKeyValue } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { dateOrDash } from "@/features/ams/schools/schools-common";
import { formatVnd, incidentStatusLabel } from "@/features/ams/utils/ams-format";

export const INCIDENT_STATUSES: AmsIncident["status"][] = ["open", "assigned", "in_progress", "waiting_parts", "resolved"];

export function IncidentDrawer({ incident, canManage, onClose }: { incident: AmsIncident | null; canManage: boolean; onClose: () => void }) {
  const { canEditCost } = useAmsAccess();
  return (
    <ErgDrawer description={incident?.assetCode} onClose={onClose} open={incident !== null} title={incident ? `${incident.code} · ${incident.title}` : ""}>
      {incident ? <IncidentForm canEditCost={canEditCost} canManage={canManage} incident={incident} key={incident.id} onDone={onClose} /> : null}
    </ErgDrawer>
  );
}

/** The technician records how it was fixed; what it cost is money, entered only by who may edit costs, also after closing. */
function IncidentForm({ incident, canManage, canEditCost, onDone }: { incident: AmsIncident; canManage: boolean; canEditCost: boolean; onDone: () => void }) {
  const update = useAmsUpdateIncidentMutation();
  const [status, setStatus] = useState(incident.status);
  const [assignee, setAssignee] = useState(incident.assigneeName ?? "");
  const [resolution, setResolution] = useState(incident.resolution ?? "");
  const [cost, setCost] = useState(incident.repairCost != null ? String(incident.repairCost) : "");
  const costValue = parseVnd(cost);
  const closed = incident.status === "resolved";
  const editable = canManage && !closed;
  const costPatch = canEditCost && costValue != null && !Number.isNaN(costValue) ? { repairCost: costValue } : {};
  const save = () =>
    update.mutate(
      {
        id: incident.id,
        patch: closed
          ? costPatch
          : { status, assigneeName: assignee.trim() || null, ...(resolution.trim() ? { resolution: resolution.trim() } : {}), ...costPatch },
      },
      { onSuccess: onDone },
    );
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2, p: 3 }}>
      <Box>
        <AmsKeyValue label="Trường" value={incident.schoolName} />
        <AmsKeyValue label="Báo lúc" value={dateOrDash(incident.reportedAt)} />
        <AmsKeyValue label="Người báo" value={incident.reporterName} />
        {closed ? <AmsKeyValue label="Xử lý xong lúc" value={dateOrDash(incident.resolvedAt)} /> : null}
        {closed && !canEditCost && incident.repairCost != null ? <AmsKeyValue label="Chi phí sửa" value={formatVnd(incident.repairCost)} /> : null}
      </Box>
      <ErgSelect disabled={!editable} label="Trạng thái" onChange={(e) => setStatus(e.target.value as AmsIncident["status"])} options={INCIDENT_STATUSES.map((s) => ({ value: s, label: incidentStatusLabel(s) }))} value={status} />
      <ErgTextField disabled={!editable} label="Người phụ trách" onChange={(e) => setAssignee(e.target.value)} value={assignee} />
      <ErgTextField disabled={!editable} label="Cách xử lý" minRows={2} multiline onChange={(e) => setResolution(e.target.value)} placeholder="Thay nguồn mới" value={resolution} />
      {canEditCost ? <AmsMoneyField helperText="Tiền linh kiện, công sửa. Để trống nếu không tốn tiền" label="Chi phí sửa" onChange={setCost} value={cost} /> : null}
      {editable || (closed && canEditCost) ? <ErgButton disabled={Number.isNaN(costValue) || (closed && costValue == null)} loading={update.isPending} onClick={save} variant="outlined">Lưu cập nhật</ErgButton> : null}
    </Box>
  );
}
