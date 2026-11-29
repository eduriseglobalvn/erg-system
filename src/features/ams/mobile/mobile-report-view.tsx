import { useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgTextField } from "@/components/erg-mui";
import { useAmsAsset, useAmsReportIncidentMutation } from "@/features/ams/api/ams-query";
import type { AmsIncident } from "@/features/ams/api/ams-types";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, MobileChoice, useGo } from "@/features/ams/mobile/mobile-ui";
import { ReportPhotos, type ReportPhoto } from "@/features/ams/mobile/report-photos";

const CAUSES = ["Không lên nguồn", "Màn hình", "Mạng", "Phím, chuột", "Chậm, treo", "Phần mềm", "Khác"];
const USABLE: Array<{ label: string; severity: AmsIncident["severity"] }> = [
  { label: "Vẫn dùng được", severity: "low" },
  { label: "Dùng tạm", severity: "medium" },
  { label: "Không dùng được", severity: "high" },
];

export function MobileReportView({ assetId }: { assetId: string }) {
  const go = useGo();
  const asset = useAmsAsset(assetId).data;
  const report = useAmsReportIncidentMutation();
  const [cause, setCause] = useState(CAUSES[0]);
  const [note, setNote] = useState("");
  const [severity, setSeverity] = useState<AmsIncident["severity"]>("medium");
  const [photos, setPhotos] = useState<ReportPhoto[]>([]);

  const submit = () =>
    report.mutate(
      { assetId, title: note.trim() ? `${cause}: ${note.trim()}` : cause, severity, photoCount: photos.length },
      { onSuccess: () => go("/ams/m/tasks") },
    );

  return (
    <>
      <MobileTopBar backTo={`/ams/m/a/${assetId}`} title="Ghi sự cố" />
      <MobileCard>
        <Typography noWrap variant="subtitle2">{asset?.code ?? "—"}</Typography>
        <Typography color="text.secondary" noWrap variant="caption">{asset ? [asset.schoolName, asset.roomName, asset.seatNo != null ? `Máy ${asset.seatNo}` : null].filter(Boolean).join(" · ") : ""}</Typography>
      </MobileCard>
      <MobileCard title="Hỏng gì">
        <MobileChoice onChange={setCause} options={CAUSES.map((c) => ({ value: c, label: c }))} value={cause} />
        <Box sx={{ mt: 1.5 }}>
          <ErgTextField fullWidth label="Mô tả thêm" multiline onChange={(e) => setNote(e.target.value)} rows={2} value={note} />
        </Box>
      </MobileCard>
      <MobileCard title="Ảnh (không bắt buộc)">
        <ReportPhotos onChange={setPhotos} photos={photos} />
      </MobileCard>
      <MobileCard title="Máy còn dùng được không">
        <MobileChoice onChange={setSeverity} options={USABLE.map((u) => ({ value: u.severity, label: u.label }))} value={severity} />
      </MobileCard>
      <ErgButton fullWidth loading={report.isPending} onClick={submit} sx={{ minHeight: 48 }} variant="contained">Ghi sự cố</ErgButton>
      {report.isError ? <Typography color="error" role="alert" sx={{ mt: 1 }} variant="body2">Không gửi được. Thử lại.</Typography> : null}
    </>
  );
}
