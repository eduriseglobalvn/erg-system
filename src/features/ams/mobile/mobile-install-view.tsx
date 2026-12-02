import { useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

import { ErgButton } from "@/components/erg-mui";
import { amsApi } from "@/features/ams/api/ams-api";
import { useAmsMovement } from "@/features/ams/api/ams-query";
import { AmsQueryState } from "@/features/ams/components/ams-ui";
import { MobileProgress } from "@/features/ams/mobile/mobile-progress";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, MobileRow, useGo } from "@/features/ams/mobile/mobile-ui";
import { MobileScanInput } from "@/features/ams/mobile/scan-input";

interface Placed { seat: number; code: string; model: string }

export function MobileInstallView({ movementId }: { movementId: string }) {
  const go = useGo();
  const query = useAmsMovement(movementId);
  const [seat, setSeat] = useState(1);
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const scan = async (raw: string) => {
    setBusy(true);
    setMessage("");
    try {
      const asset = await amsApi.findByQr(raw);
      if (placed.some((p) => p.code === asset.code)) setMessage(`${asset.code} đã quét rồi.`);
      else setPlaced((list) => [...list, { seat, code: asset.code, model: asset.model }]);
    } catch {
      setMessage(`Không tìm thấy tài sản có mã "${raw}". Quét lại tem.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AmsQueryState query={query}>
      {(mv) => (
        <>
          <MobileTopBar backTo="/ams/m/tasks" subtitle={mv.toLabel} title={`Lắp máy ${mv.code}`} />
          <MobileCard>
            <Box sx={{ alignItems: "baseline", display: "flex", justifyContent: "space-between" }}>
              <Typography variant="h6">{placed.length} / {mv.assetCount}</Typography>
              <Typography color="text.secondary" variant="caption">còn {Math.max(0, mv.assetCount - placed.length)} thiết bị</Typography>
            </Box>
            <MobileProgress done={placed.length} label="Tiến độ lắp máy" total={mv.assetCount} />
          </MobileCard>
          <MobileCard title="Vị trí đang lắp">
            <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, mb: 1.5 }}>
              <IconButton aria-label="Vị trí trước" disabled={seat <= 1} onClick={() => setSeat((s) => s - 1)} sx={{ height: 44, width: 44 }}><ChevronLeftRoundedIcon /></IconButton>
              <Typography sx={{ flex: 1, textAlign: "center" }} variant="h5">Máy {seat}</Typography>
              <IconButton aria-label="Vị trí sau" onClick={() => setSeat((s) => s + 1)} sx={{ height: 44, width: 44 }}><ChevronRightRoundedIcon /></IconButton>
            </Box>
            <MobileScanInput busy={busy} label="Mã tem thiết bị" onCode={(c) => void scan(c)} placeholder="ERG-PC-0478" />
            {message ? <Typography color="error" role="alert" sx={{ mt: 1 }} variant="body2">{message}</Typography> : null}
          </MobileCard>
          <MobileCard title="Vừa lắp">
            {placed.length === 0 ? <Typography color="text.secondary" variant="body2">Chưa quét thiết bị nào.</Typography> : null}
            {[...placed].reverse().slice(0, 5).map((p) => (
              <MobileRow key={p.code} meta={p.model} mono title={`Máy ${p.seat} · ${p.code}`} />
            ))}
          </MobileCard>
          <ErgButton fullWidth onClick={() => go(`/ams/m/sign/${mv.id}`)} sx={{ minHeight: 48 }} variant="contained">Sang bước ký nhận</ErgButton>
        </>
      )}
    </AmsQueryState>
  );
}
