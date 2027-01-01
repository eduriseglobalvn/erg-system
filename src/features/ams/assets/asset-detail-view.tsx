import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { ErgButton, ErgStatusChip, ergChipTabsSx } from "@/components/erg-mui";
import { useAmsAsset, useAmsCategories } from "@/features/ams/api/ams-query";
import { AssetDepreciationTab } from "@/features/ams/assets/asset-depreciation-tab";
import { AssetFilesTab, AssetHistoryTab, AssetIncidentsTab } from "@/features/ams/assets/asset-history-tabs";
import { AssetOverviewTab } from "@/features/ams/assets/asset-overview-tab";
import { AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { assetStatusLabel, assetStatusTone, ownershipLabel } from "@/features/ams/utils/ams-format";

type TabKey = "overview" | "history" | "incidents" | "depreciation" | "files";

export function AssetDetailView({ assetId }: { assetId: string }) {
  const query = useAmsAsset(assetId);
  const categories = useAmsCategories().data;
  const { canSeeCost, canManageMovements } = useAmsAccess();
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabKey>("overview");
  const asset = query.data;

  return (
    <AmsPageFrame
      actions={canManageMovements ? <ErgButton onClick={() => void navigate({ to: "/ams/movements" })} variant="contained">Luân chuyển / thu hồi</ErgButton> : undefined}
      crumb={`Tài sản / ${asset?.code ?? ""}`}
      description={asset ? `${asset.categoryName} · Serial ${asset.serial ?? "—"} · Lô mua ${asset.lotCode ?? "—"}` : undefined}
      title={asset?.model ?? "Hồ sơ tài sản"}
    >
      <AmsQueryState query={query}>
        {(a) => (
          <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}>
            <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
              <ErgStatusChip label={assetStatusLabel(a.status)} tone={assetStatusTone(a.status)} />
              <ErgStatusChip dot={false} label={ownershipLabel(a.ownership)} tone="info" />
              <Typography color="text.secondary" variant="body2">{a.code}</Typography>
            </Box>
            <Tabs aria-label="Hồ sơ tài sản" onChange={(_, v: TabKey) => setTab(v)} scrollButtons={false} sx={ergChipTabsSx} value={tab} variant="scrollable">
              <Tab label="Tổng quan" value="overview" />
              <Tab label="Lịch sử" value="history" />
              <Tab label="Sự cố" value="incidents" />
              {canSeeCost ? <Tab label="Khấu hao" value="depreciation" /> : null}
              <Tab label="Tệp" value="files" />
            </Tabs>
            {tab === "overview" ? <AssetOverviewTab asset={a} /> : null}
            {tab === "history" ? <AssetHistoryTab assetId={a.id} /> : null}
            {tab === "incidents" ? <AssetIncidentsTab assetId={a.id} /> : null}
            {tab === "depreciation" && canSeeCost ? <AssetDepreciationTab asset={a} months={categories?.find((c) => c.id === a.categoryId)?.depreciationMonths ?? null} /> : null}
            {tab === "files" ? <AssetFilesTab /> : null}
          </Box>
        )}
      </AmsQueryState>
    </AmsPageFrame>
  );
}
