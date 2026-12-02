import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgEmptyState, ErgStatusChip } from "@/components/erg-mui";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { useAmsAssetEvents, useAmsIncidents } from "@/features/ams/api/ams-query";
import { AmsCard, AmsQueryState } from "@/features/ams/components/ams-ui";
import { incidentStatusLabel } from "@/features/ams/utils/ams-format";

const row = { borderBottom: "1px solid", borderColor: "divider", minWidth: 0, py: 1.25 } as const;

export function AssetHistoryTab({ assetId }: { assetId: string }) {
  const query = useAmsAssetEvents(assetId);
  return (
    <AmsCard subtitle="Mọi thao tác, kèm biên bản và người làm" title="Lịch sử">
      <AmsQueryState empty={{ title: "Chưa có lịch sử" }} query={query}>
        {(events) =>
          events.map((e) => (
            <Box key={e.id} sx={row}>
              <Typography variant="subtitle2">{e.title}</Typography>
              <Typography color="text.secondary" noWrap variant="caption">
                {[formatDateTimeVi(e.at) || "—", e.actorName, e.refCode].filter(Boolean).join(" · ")}
              </Typography>
            </Box>
          ))
        }
      </AmsQueryState>
    </AmsCard>
  );
}

export function AssetIncidentsTab({ assetId }: { assetId: string }) {
  const query = useAmsIncidents();
  const own = query.data?.filter((i) => i.assetId === assetId);
  return (
    <AmsCard title="Sự cố">
      <AmsQueryState empty={{ title: "Chưa có sự cố nào" }} query={{ ...query, data: own }}>
        {(incidents) =>
          incidents.map((i) => (
            <Box key={i.id} sx={{ ...row, alignItems: "center", display: "flex", gap: 2, justifyContent: "space-between" }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography noWrap title={i.title} variant="subtitle2">{i.title}</Typography>
                <Typography color="text.secondary" variant="caption">{i.code} · {formatDateTimeVi(i.reportedAt) || "—"}</Typography>
              </Box>
              <ErgStatusChip label={incidentStatusLabel(i.status)} tone={i.status === "resolved" ? "success" : "warning"} />
            </Box>
          ))
        }
      </AmsQueryState>
    </AmsCard>
  );
}

export function AssetFilesTab() {
  return <ErgEmptyState description="Ảnh, hoá đơn và tệp đính kèm sẽ hiện ở đây khi nối backend." title="Chưa có tệp đính kèm" />;
}
