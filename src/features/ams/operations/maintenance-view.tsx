import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgMetricStrip, ErgStatusChip, ergChipTabsSx } from "@/components/erg-mui";
import { useAmsIncidents } from "@/features/ams/api/ams-query";
import type { AmsIncident } from "@/features/ams/api/ams-types";
import { AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { IncidentDrawer } from "@/features/ams/operations/incident-drawer";
import { IncidentReportDialog } from "@/features/ams/operations/incident-report-dialog";
import { dateOrDash, TruncatedName } from "@/features/ams/schools/schools-common";
import type { AmsTone } from "@/features/ams/utils/ams-format";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { radius } = ergEnterpriseTokens;

const SEVERITY: Record<AmsIncident["severity"], { label: string; tone: AmsTone }> = {
  low: { label: "Thấp", tone: "neutral" },
  medium: { label: "Trung bình", tone: "warning" },
  high: { label: "Cao", tone: "error" },
};
const SOURCE: Record<AmsIncident["source"], string> = { qr: "báo qua QR", staff: "ghi nhận", audit: "phát hiện khi kiểm kê" };

const COLUMNS: Array<{ title: string; statuses: AmsIncident["status"][] }> = [
  { title: "Mới báo", statuses: ["open"] },
  { title: "Đang xử lý", statuses: ["assigned", "in_progress"] },
  { title: "Chờ linh kiện, bảo hành", statuses: ["waiting_parts"] },
];
const CLOSED: typeof COLUMNS = [{ title: "Đã xong", statuses: ["resolved"] }];

function IncidentCard({ incident, onOpen }: { incident: AmsIncident; onOpen: () => void }) {
  return (
    <ButtonBase
      onClick={onOpen}
      sx={{ alignItems: "stretch", bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: `${radius.control}px`, display: "flex", flexDirection: "column", gap: 0.5, minWidth: 0, p: 1.5, textAlign: "left" }}
    >
      <Box sx={{ alignItems: "center", display: "flex", gap: 1, justifyContent: "space-between" }}>
        <Typography color="text.secondary" sx={{ fontFamily: "monospace" }} variant="caption">{incident.code}</Typography>
        <ErgStatusChip label={SEVERITY[incident.severity].label} tone={SEVERITY[incident.severity].tone} />
      </Box>
      <TruncatedName name={incident.title} variant="body2" />
      <Typography color="text.secondary" noWrap title={`${incident.schoolName} · ${incident.assetCode}`} variant="caption">{incident.schoolName} · {incident.assetCode}</Typography>
      <Typography color="text.secondary" noWrap variant="caption">
        {incident.assigneeName ?? `${incident.reporterName} ${SOURCE[incident.source]}`} · {dateOrDash(incident.reportedAt)}
      </Typography>
    </ButtonBase>
  );
}

type View = "active" | "closed";

export function MaintenanceView() {
  const query = useAmsIncidents();
  const { canReportIncident, canResolveIncident } = useAmsAccess();
  const [tab, setTab] = useState<View>("active");
  const [selected, setSelected] = useState<AmsIncident | null>(null);
  const [reporting, setReporting] = useState(false);
  return (
    <AmsPageFrame
      actions={canReportIncident ? <ErgButton onClick={() => setReporting(true)} variant="contained">Ghi sự cố</ErgButton> : undefined}
      crumb="Vận hành"
      description="Sự cố do giáo viên quét QR báo hoặc nhân viên IT ghi. Khi xử lý xong, ghi cách xử lý và chi phí sửa để tính vào chi phí của trường"
      title="Bảo trì & sự cố"
    >
      <AmsQueryState empty={{ title: "Chưa có sự cố nào", description: "Khi có thiết bị báo lỗi, sự cố sẽ hiện ở đây." }} query={query}>
        {(incidents) => {
          const active = incidents.filter((i) => i.status !== "resolved");
          const closed = incidents.filter((i) => i.status === "resolved");
          const columns = tab === "active" ? COLUMNS : CLOSED;
          return (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <ErgMetricStrip
                items={[{ label: "Sự cố đang mở", value: active.length, hint: `${incidents.filter((i) => i.status === "open").length} chưa ai nhận` }]}
              />
              <Tabs onChange={(_, v: View) => setTab(v)} scrollButtons={false} sx={ergChipTabsSx} value={tab} variant="scrollable">
                <Tab label={`Sự cố ${active.length}`} value="active" />
                <Tab label={`Đã đóng ${closed.length}`} value="closed" />
              </Tabs>
              <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: `repeat(${columns.length}, minmax(0, 1fr))` } }}>
                {columns.map((col) => {
                  const cards = incidents.filter((i) => col.statuses.includes(i.status));
                  return (
                    <Box key={col.title} sx={{ bgcolor: "background.default", border: "1px solid", borderColor: "divider", borderRadius: `${radius.card}px`, display: "flex", flexDirection: "column", gap: 1.25, minWidth: 0, p: 1.5 }}>
                      <Typography component="h2" variant="subtitle2">{col.title} {cards.length}</Typography>
                      {cards.map((i) => <IncidentCard incident={i} key={i.id} onOpen={() => setSelected(i)} />)}
                    </Box>
                  );
                })}
              </Box>
            </Box>
          );
        }}
      </AmsQueryState>
      {reporting ? <IncidentReportDialog onClose={() => setReporting(false)} /> : null}
      <IncidentDrawer canManage={canResolveIncident} incident={selected} onClose={() => setSelected(null)} />
    </AmsPageFrame>
  );
}
