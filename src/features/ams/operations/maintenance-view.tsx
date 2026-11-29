import { useState } from "react";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tabs from "@mui/material/Tabs";

import { ErgDataTableShell, ErgStatusChip, ErgTable, ergChipTabsSx } from "@/components/erg-mui";
import { useAmsIncidents } from "@/features/ams/api/ams-query";
import type { AmsIncident } from "@/features/ams/api/ams-types";
import { AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { IncidentDrawer, INCIDENT_STATUSES } from "@/features/ams/operations/incident-drawer";
import { dateOrDash, TruncatedName } from "@/features/ams/schools/schools-common";
import { incidentStatusLabel, type AmsTone } from "@/features/ams/utils/ams-format";

const SEVERITY: Record<AmsIncident["severity"], { label: string; tone: AmsTone }> = {
  low: { label: "Thấp", tone: "neutral" },
  medium: { label: "Trung bình", tone: "warning" },
  high: { label: "Cao", tone: "error" },
};

type Filter = "all" | AmsIncident["status"];

export function MaintenanceView() {
  const query = useAmsIncidents();
  const { canManage } = useAmsAccess();
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<AmsIncident | null>(null);
  return (
    <AmsPageFrame crumb="Vận hành" description="Sự cố do giáo viên quét QR báo, nhân viên IT hoặc kiểm kê ghi nhận" title="Bảo trì & sự cố">
      <AmsQueryState empty={{ title: "Chưa có sự cố nào", description: "Khi có thiết bị báo lỗi, sự cố sẽ hiện ở đây." }} query={query}>
        {(incidents) => {
          const count = (f: Filter) => (f === "all" ? incidents.length : incidents.filter((i) => i.status === f).length);
          const rows = filter === "all" ? incidents : incidents.filter((i) => i.status === filter);
          return (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Tabs onChange={(_, v: Filter) => setFilter(v)} scrollButtons={false} sx={ergChipTabsSx} value={filter} variant="scrollable">
                <Tab label={`Tất cả ${count("all")}`} value="all" />
                {INCIDENT_STATUSES.map((s) => <Tab key={s} label={`${incidentStatusLabel(s)} ${count(s)}`} value={s} />)}
              </Tabs>
              <ErgDataTableShell>
                <ErgTable>
                  <TableHead>
                    <TableRow>
                      <TableCell>Mã</TableCell>
                      <TableCell>Sự cố</TableCell>
                      <TableCell>Trường</TableCell>
                      <TableCell>Mức độ</TableCell>
                      <TableCell>Phụ trách</TableCell>
                      <TableCell>Báo lúc</TableCell>
                      <TableCell>Trạng thái</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.map((i) => (
                      <TableRow hover key={i.id} onClick={() => setSelected(i)} sx={{ cursor: "pointer" }}>
                        <TableCell sx={{ fontFamily: "monospace" }}>{i.code}</TableCell>
                        <TableCell sx={{ maxWidth: 280 }}><TruncatedName name={i.title} variant="body2" /></TableCell>
                        <TableCell sx={{ maxWidth: 200 }}><TruncatedName name={i.schoolName} variant="body2" /></TableCell>
                        <TableCell><ErgStatusChip label={SEVERITY[i.severity].label} tone={SEVERITY[i.severity].tone} /></TableCell>
                        <TableCell>{i.assigneeName ?? "—"}</TableCell>
                        <TableCell>{dateOrDash(i.reportedAt)}</TableCell>
                        <TableCell>{incidentStatusLabel(i.status)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </ErgTable>
              </ErgDataTableShell>
            </Box>
          );
        }}
      </AmsQueryState>
      <IncidentDrawer canManage={canManage} incident={selected} onClose={() => setSelected(null)} />
    </AmsPageFrame>
  );
}
