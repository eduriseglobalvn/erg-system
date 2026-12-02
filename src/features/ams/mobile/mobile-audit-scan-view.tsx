import { useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgStatusChip } from "@/components/erg-mui";
import { useAmsAssets, useAmsRecordAuditScanMutation, useAmsRoom } from "@/features/ams/api/ams-query";
import type { AmsAsset } from "@/features/ams/api/ams-types";
import { AmsQueryState } from "@/features/ams/components/ams-ui";
import { MobileProgress } from "@/features/ams/mobile/mobile-progress";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, MobileRow } from "@/features/ams/mobile/mobile-ui";
import { MobileScanInput } from "@/features/ams/mobile/scan-input";

const seatLabel = (a: AmsAsset) => (a.seatNo != null ? `Máy ${a.seatNo}` : a.categoryName);

export function MobileAuditScanView({ roundId, roomId }: { roundId: string; roomId: string }) {
  const room = useAmsRoom(roomId);
  const assets = useAmsAssets({ schoolId: room.data?.schoolId, size: 200 });
  const record = useAmsRecordAuditScanMutation();
  const [seen, setSeen] = useState<string[]>([]);
  const [strays, setStrays] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  const expected = (assets.data?.items ?? []).filter((a) => a.roomId === roomId);
  const mark = async (asset: AmsAsset) => {
    if (seen.includes(asset.code)) return setMessage(`${asset.code} đã kiểm rồi.`);
    try {
      await record.mutateAsync({ roundId, roomId, assetCode: asset.code });
      setMessage("");
      setSeen((s) => [asset.code, ...s]);
    } catch {
      setMessage(`Chưa ghi được ${asset.code}. Thử lại.`);
    }
  };
  const onCode = (raw: string) => {
    const hit = expected.find((a) => a.code === raw || a.qrToken === raw);
    if (hit) return void mark(hit);
    setStrays((s) => (s.includes(raw) ? s : [raw, ...s]));
  };

  const todo = expected.filter((a) => !seen.includes(a.code));
  return (
    <AmsQueryState query={{ data: room.data && assets.data ? room.data : undefined, isLoading: room.isLoading || assets.isLoading, isError: room.isError || assets.isError, refetch: room.refetch as never }}>
      {(r) => (
        <>
          <MobileTopBar backTo="/ams/m/audit" subtitle={`${seen.length} / ${expected.length} · còn ${todo.length} chưa kiểm`} title={r.name} />
          <MobileCard>
            <Box sx={{ alignItems: "baseline", display: "flex", justifyContent: "space-between" }}>
              <Typography variant="h6">{seen.length} / {expected.length}</Typography>
              <Typography color="text.secondary" variant="caption">đã kiểm</Typography>
            </Box>
            <MobileProgress done={seen.length} label="Tiến độ kiểm kê phòng" total={expected.length} />
          </MobileCard>
          <MobileCard title="Quét tem">
            <MobileScanInput busy={record.isPending} label="Mã tem thiết bị" onCode={onCode} placeholder="ERG-PC-0356" />
            {message ? <Typography color="error" role="alert" sx={{ mt: 1 }} variant="body2">{message}</Typography> : null}
            <Typography color="text.secondary" sx={{ display: "block", mt: 1 }} variant="caption">Quét tem thì tự tính Có mặt. Chạm một dòng bên dưới khi tem rách.</Typography>
          </MobileCard>
          {strays.length ? (
            <MobileCard title="Không thuộc phòng này">
              {strays.map((c) => <MobileRow key={c} meta="Sai chỗ, báo quản lý" mono title={c} trailing={<ErgStatusChip label="Sai chỗ" tone="warning" />} />)}
            </MobileCard>
          ) : null}
          <MobileCard title={`Đã kiểm ${seen.length}`}>
            {seen.map((code) => {
              const a = expected.find((x) => x.code === code);
              return <MobileRow key={code} meta={a ? `${seatLabel(a)} · ${a.model}` : undefined} mono title={code} trailing={<ErgStatusChip label="Có mặt" tone="success" />} />;
            })}
          </MobileCard>
          <MobileCard title={`Chưa kiểm ${todo.length}`}>
            {todo.map((a) => <MobileRow key={a.id} meta={`${seatLabel(a)} · ${a.model}`} mono onClick={() => void mark(a)} title={a.code} trailing={<ErgStatusChip dot={false} label="Chưa quét" tone="neutral" />} />)}
          </MobileCard>
        </>
      )}
    </AmsQueryState>
  );
}
