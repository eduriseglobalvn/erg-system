import { useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgStatusChip } from "@/components/erg-mui";
import { amsApi } from "@/features/ams/api/ams-api";
import { useAmsPairLabelMutation, useAmsPrintJob } from "@/features/ams/api/ams-query";
import type { AmsAsset } from "@/features/ams/api/ams-types";
import { AmsQueryState } from "@/features/ams/components/ams-ui";
import { pairResult } from "@/features/ams/mobile/label-pair";
import { MobileProgress } from "@/features/ams/mobile/mobile-progress";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, monoSx } from "@/features/ams/mobile/mobile-ui";
import { MobileScanInput } from "@/features/ams/mobile/scan-input";

function Step({ n, title, value }: { n: number; title: string; value: string | null }) {
  return (
    <MobileCard>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.5 }}>
        <Typography sx={{ bgcolor: value ? "success.main" : "action.hover", borderRadius: "50%", color: value ? "success.contrastText" : "text.secondary", height: 28, lineHeight: "28px", textAlign: "center", width: 28 }} variant="subtitle2">{n}</Typography>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography color="text.secondary" variant="caption">{title}</Typography>
          {value ? <Typography noWrap sx={monoSx} variant="subtitle1">{value}</Typography> : null}
        </Box>
        {value ? <ErgStatusChip label="Đã quét" tone="success" /> : null}
      </Box>
    </MobileCard>
  );
}

export function MobileLabelPairView({ jobId }: { jobId: string }) {
  const job = useAmsPrintJob(jobId);
  const pair = useAmsPairLabelMutation();
  const [asset, setAsset] = useState<AmsAsset | null>(null);
  const [serial, setSerial] = useState("");
  const [paired, setPaired] = useState(0);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const reset = () => { setAsset(null); setSerial(""); setSaved(false); setMessage(""); };
  const scanLabel = async (code: string) => {
    setBusy(true);
    setMessage("");
    try {
      setAsset(await amsApi.findByQr(code));
    } catch {
      setMessage(`Không tìm thấy tài sản có mã "${code}".`);
    } finally {
      setBusy(false);
    }
  };
  const save = () =>
    asset && pair.mutate({ assetCode: asset.code, serial }, { onSuccess: () => { setSaved(true); setPaired((n) => n + 1); } });

  const result = asset && serial ? pairResult(asset.code, serial, asset) : null;

  return (
    <AmsQueryState query={job}>
      {(j) => (
        <>
          <MobileTopBar backTo="/ams/m/tasks" subtitle={`${j.pairedCount + paired} / ${j.labelCount}`} title={`Dán tem · ${j.code}`} />
          <MobileProgress done={j.pairedCount + paired} label="Tiến độ dán tem" total={j.labelCount} />
          <Box sx={{ mt: 1.5 }} />
          <Step n={1} title="Quét tem vừa dán" value={asset?.code ?? null} />
          {asset ? null : (
            <MobileCard>
              <MobileScanInput busy={busy} label="Mã tem" onCode={(c) => void scanLabel(c)} placeholder="ERG-PC-0461" />
              {message ? <Typography color="error" role="alert" sx={{ mt: 1 }} variant="body2">{message}</Typography> : null}
            </MobileCard>
          )}
          <Step n={2} title="Quét mã vạch serial trên máy" value={serial || null} />
          {asset && !serial ? (
            <MobileCard><MobileScanInput label="Serial trên máy" onCode={setSerial} placeholder="9QW3T25" useCamera={false} /></MobileCard>
          ) : null}
          {asset && result ? (
            <MobileCard title={result === "match" ? "Khớp. Tem đúng máy." : result === "filled" ? "Sổ chưa có serial" : "Lệch serial"}>
              <Typography variant="body2">
                {result === "match" ? `Sổ ghi ${asset.code} có serial ${serial}.` : null}
                {result === "filled" ? `Ghi nhận sẽ tự điền serial ${serial} cho ${asset.code}.` : null}
                {result === "mismatch" ? `Sổ ghi ${asset.code} có serial ${asset.serial}, nhưng máy này là ${serial}. Có thể dán nhầm tem.` : null}
              </Typography>
              {saved ? <Typography role="status" sx={{ mt: 1 }} variant="subtitle2">Đã ghi nhận.</Typography> : null}
              {pair.isError ? <Typography color="error" role="alert" sx={{ mt: 1 }} variant="body2">Không ghi được. Thử lại.</Typography> : null}
            </MobileCard>
          ) : null}
          {saved ? (
            <ErgButton fullWidth onClick={reset} sx={{ minHeight: 48 }} variant="contained">Quét tem tiếp theo</ErgButton>
          ) : result ? (
            <Box sx={{ display: "flex", gap: 1 }}>
              <ErgButton fullWidth loading={pair.isPending} onClick={save} sx={{ minHeight: 48 }} variant="contained">{result === "mismatch" ? "Đổi serial trong sổ" : "Ghi nhận ghép tem"}</ErgButton>
              <ErgButton fullWidth onClick={reset} sx={{ minHeight: 48 }} variant="outlined">Bóc dán lại</ErgButton>
            </Box>
          ) : null}
        </>
      )}
    </AmsQueryState>
  );
}
