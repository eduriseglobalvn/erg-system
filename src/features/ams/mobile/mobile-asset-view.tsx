import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import InventoryRoundedIcon from "@mui/icons-material/Inventory2Rounded";
import ReportProblemRoundedIcon from "@mui/icons-material/ReportProblemRounded";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";

import { ErgButton, ErgStatusChip } from "@/components/erg-mui";
import { useAmsAsset, useAmsAssetEvents } from "@/features/ams/api/ams-query";
import type { AmsAsset } from "@/features/ams/api/ams-types";
import { AmsKeyValue, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, MobileTile, tileGridSx, useGo } from "@/features/ams/mobile/mobile-ui";
import { formatDateVi } from "@/domain/formatters/format-date";
import { assetStatusLabel, assetStatusTone } from "@/features/ams/utils/ams-format";

const EVENT_KIND: Record<string, string> = {
  created: "Tạo mới",
  label_paired: "Ghép tem",
  moved: "Chuyển",
  incident: "Sự cố",
  repaired: "Sửa xong",
  audited: "Kiểm kê",
  edited: "Sửa thông tin",
  depreciated: "Khấu hao",
};

const place = (a: AmsAsset) =>
  [a.schoolName, a.roomName, a.seatNo != null ? `Máy ${a.seatNo}` : null].filter(Boolean).join(" · ") || "Chưa có vị trí";

export function MobileAssetView({ assetId }: { assetId: string }) {
  const go = useGo();
  const query = useAmsAsset(assetId);
  const { canManageMovements, canReportIncident } = useAmsAccess();
  const events = useAmsAssetEvents(assetId).data ?? [];

  return (
    <AmsQueryState query={query}>
      {(a) => (
        <>
          <MobileTopBar
            backTo="/ams/m/scan"
            mono
            subtitle={a.model}
            title={a.code}
            trailing={<ErgStatusChip label={assetStatusLabel(a.status)} tone={assetStatusTone(a.status)} />}
          />
          <MobileCard>
            <Typography variant="subtitle2">{place(a)}</Typography>
            <Typography color="text.secondary" variant="caption">{a.categoryName}</Typography>
          </MobileCard>
          {canReportIncident || canManageMovements ? (
            <MobileCard>
              <Box sx={tileGridSx}>
                {canReportIncident ? <MobileTile icon={<ReportProblemRoundedIcon />} label="Báo hỏng" onClick={() => go(`/ams/m/a/${a.id}/report`)} /> : null}
                {canManageMovements ? <MobileTile icon={<SwapHorizRoundedIcon />} label="Đổi vị trí" onClick={() => go("/ams/m/move")} /> : null}
                {canManageMovements ? <MobileTile icon={<InventoryRoundedIcon />} label="Rút về kho" onClick={() => go("/ams/m/move")} /> : null}
              </Box>
            </MobileCard>
          ) : null}
          <MobileCard title="Thông tin">
            <AmsKeyValue label="Serial" value={a.serial} />
            <AmsKeyValue label="Bảo hành" value={a.warrantyUntil ? `đến ${formatDateVi(a.warrantyUntil)}` : null} />
            <AmsKeyValue label="Lô mua" value={a.lotCode} />
            <AmsKeyValue label="Người dùng" value={a.ownerUserName} />
          </MobileCard>
          <MobileCard title="Lịch sử" trailing={<Typography color="text.secondary" variant="caption">{events.length} mục</Typography>}>
            {events.slice(0, 5).map((e) => (
              <Box key={e.id} sx={{ alignItems: "center", borderTop: "1px solid", borderColor: "divider", display: "flex", gap: 1, minHeight: 44, minWidth: 0, "&:first-of-type": { borderTop: 0 } }}>
                <ErgStatusChip dot={false} label={EVENT_KIND[e.kind] ?? e.kind} tone="neutral" />
                <Typography color="text.secondary" noWrap sx={{ minWidth: 0 }} variant="caption">{formatDateVi(e.at)} · {e.title}</Typography>
              </Box>
            ))}
          </MobileCard>
          <ErgButton fullWidth onClick={() => go("/ams/m/scan")} sx={{ minHeight: 48 }} variant="contained">Quét máy tiếp theo</ErgButton>
        </>
      )}
    </AmsQueryState>
  );
}
