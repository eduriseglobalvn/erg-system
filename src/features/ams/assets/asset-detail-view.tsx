import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { ErgButton, ErgConfirmDialog, ErgStatusChip, ergChipTabsSx } from "@/components/erg-mui";
import { useAmsAsset, useAmsCategories, useAmsDeleteAssetMutation } from "@/features/ams/api/ams-query";
import { LendDialog } from "@/features/ams/assets/lend-dialog";
import { AssetEditDialog } from "@/features/ams/assets/asset-edit-dialog";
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
  const { canSeeCost, canEditCost, canManageAssets, canDeleteAssets, canManageMovements } = useAmsAccess();
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabKey>("overview");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [lending, setLending] = useState(false);
  const remove = useAmsDeleteAssetMutation();
  const asset = query.data;
  const inUse = asset?.status === "deployed" || asset?.status === "lent";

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
              <Box sx={{ display: "flex", gap: 1, ml: "auto" }}>
                {canManageMovements && a.status === "in_stock" ? <ErgButton onClick={() => setLending(true)} size="small" variant="outlined">Cho mượn</ErgButton> : null}
                {canManageAssets ? <ErgButton onClick={() => setEditing(true)} size="small" variant="outlined">Sửa thông tin</ErgButton> : null}
                {canDeleteAssets && !inUse ? <ErgButton color="error" onClick={() => setDeleting(true)} size="small" variant="text">Xoá</ErgButton> : null}
              </Box>
            </Box>
            <AssetEditDialog asset={a} canEditCost={canEditCost} onClose={() => setEditing(false)} open={editing} />
            {lending ? <LendDialog asset={a} onClose={() => setLending(false)} /> : null}
            <ErgConfirmDialog
              confirmLabel="Xoá tài sản"
              description="Chỉ xoá khi nhập nhầm. Máy hỏng, mất hay bán thì đổi trạng thái để giữ lịch sử và số liệu khấu hao."
              destructive
              loading={remove.isPending}
              onCancel={() => setDeleting(false)}
              onConfirm={() => remove.mutate(a.id, { onSuccess: () => void navigate({ to: "/ams/assets" }), onSettled: () => setDeleting(false) })}
              open={deleting}
              title={`Xoá ${a.code}?`}
            />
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
            {tab === "depreciation" && canSeeCost ? <AssetDepreciationTab asset={a} months={a.depreciationMonths ?? categories?.find((c) => c.id === a.categoryId)?.depreciationMonths ?? null} /> : null}
            {tab === "files" ? <AssetFilesTab /> : null}
          </Box>
        )}
      </AmsQueryState>
    </AmsPageFrame>
  );
}
