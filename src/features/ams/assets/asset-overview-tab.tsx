import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Link } from "@tanstack/react-router";

import { formatDateVi } from "@/domain/formatters/format-date";
import type { AmsAsset } from "@/features/ams/api/ams-types";
import { AmsCard, AmsKeyValue } from "@/features/ams/components/ams-ui";
import { AmsQrCode } from "@/features/ams/labels/ams-qr-code";
import { labelUrl } from "@/features/ams/labels/label-token";
import { ownershipLabel } from "@/features/ams/utils/ams-format";

const dash = (v: string | null | undefined) => v || "—";
const LABEL_STATE = { none: "Chưa in tem", printed: "Đã in tem", paired: "Đã dán tem" } as const;

/** Tab "Tổng quan": location, identity, and QR card. No money here (see the depreciation tab). */
export function AssetOverviewTab({ asset: a }: { asset: AmsAsset }) {
  const place = [a.roomName, a.seatNo != null ? `Máy ${a.seatNo}` : null].filter(Boolean).join(" · ");
  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 2fr) minmax(0, 1fr)" } }}>
      <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}>
        <AmsCard title="Đang ở đâu">
          <AmsKeyValue label="Trường (từ LMS)" value={a.schoolName ?? "Kho trung tâm"} />
          <AmsKeyValue label="Phòng, vị trí" value={dash(place)} />
          <AmsKeyValue label="Hợp đồng" value={dash(a.contractCode)} />
          <AmsKeyValue
            label={a.status === "lent" ? "Người mượn" : "Người giữ máy"}
            value={a.ownerUserName ? `${a.ownerUserName}${a.ownerUserId ? "" : " (tên gõ tay)"}` : "—"}
          />
        </AmsCard>
        <AmsCard title="Thông tin tài sản">
          <AmsKeyValue label="Mã tài sản" value={a.code} />
          <AmsKeyValue label="Loại" value={a.categoryName} />
          <AmsKeyValue label="Model" value={a.model} />
          <AmsKeyValue label="Số serial" value={dash(a.serial)} />
          <AmsKeyValue label="Hình thức" value={ownershipLabel(a.ownership)} />
          <AmsKeyValue label="Lô mua" value={dash(a.lotCode)} />
          <AmsKeyValue label="Ngày mua" value={dash(formatDateVi(a.purchaseDate))} />
          <AmsKeyValue label="Bảo hành đến" value={dash(formatDateVi(a.warrantyUntil))} />
          {a.disposedOn ? <AmsKeyValue label="Rời sổ từ ngày" value={dash(formatDateVi(a.disposedOn))} /> : null}
          <AmsKeyValue label="Ghi chú" value={dash(a.note)} />
        </AmsCard>
      </Box>
      <AmsCard action={<Typography variant="caption">{LABEL_STATE[a.labelState]}</Typography>} title="Mã QR">
        <Box sx={{ alignItems: "center", display: "flex", gap: 2 }}>
          <AmsQrCode size={120} value={labelUrl(a.qrToken)} />
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap title={a.qrToken} variant="body2">{a.qrToken}</Typography>
            <Typography color="text.secondary" variant="caption">Mã trong QR là mã ngẫu nhiên, không đổi khi sửa mã tài sản.</Typography>
          </Box>
        </Box>
        {a.schoolId && a.roomId ? (
          <Typography sx={{ mt: 1.5 }} variant="body2">
            <Link params={{ schoolId: a.schoolId, roomId: a.roomId }} to="/ams/schools/$schoolId/rooms/$roomId">Xem trên sơ đồ phòng</Link>
          </Typography>
        ) : null}
      </AmsCard>
    </Box>
  );
}
